/**
 * ==========================================================================
 * Google Apps Script - Control de Predios Educativos (Sincronización en Línea)
 * ==========================================================================
 * 
 * Instrucciones:
 * 1. Cree una copia de su archivo Excel en Google Sheets (Archivo -> Guardar como Google Sheets).
 * 2. En la hoja de cálculo, vaya a Extensiones -> Apps Script.
 * 3. Reemplace todo el contenido del archivo Code.gs con este script.
 * 4. Configure la constante ROOT_FOLDER_ID si desea utilizar una carpeta específica de Drive.
 * 5. Haga clic en Implementar -> Nueva implementación -> Web App (Tipo: Aplicación Web).
 *    - Ejecutar como: Yo (su cuenta de correo).
 *    - Quién tiene acceso: Cualquiera (Anyone).
 * 6. Copie la URL del Web App y péguela en el archivo config.js o en la UI del frontend.
 */

// CONFIGURACIÓN GLOBAL
// Reemplace con el ID de una carpeta de Drive si desea una carpeta raíz específica.
// Si se deja vacío, se creará una carpeta llamada "Registro_Matriculas_Sedes" en la raíz de su Google Drive.
const ROOT_FOLDER_ID = "";

// ID de la hoja de cálculo (Si el script está "vinculado" a la hoja de cálculo,
// se puede dejar vacío y usará SpreadsheetApp.getActiveSpreadsheet()).
const SPREADSHEET_ID = "";

/**
 * Maneja peticiones HTTP GET (Verificaciones y lectura de registros actuales)
 */
function doGet(e) {
  try {
    var action = e.parameter.action;
    
    // Acción de Prueba de Conexión
    if (action === "test") {
      return makeJsonResponse({ status: "ok", message: "Conexión exitosa con el script." });
    }
    
    // Obtener datos actuales de una Sede Educativa
    if (action === "getSede") {
      var daneSede = e.parameter.daneSede;
      if (!daneSede) {
        return makeJsonResponse({ status: "error", message: "Falta el parámetro 'daneSede'." });
      }
      
      var data = findSedeInSheet(daneSede);
      if (data) {
        return makeJsonResponse({ status: "success", data: data });
      } else {
        return makeJsonResponse({ status: "not_found", message: "Sede no registrada en el listado." });
      }
    }
    
    return makeJsonResponse({ status: "error", message: "Acción no reconocida o no permitida." });
    
  } catch (err) {
    return makeJsonResponse({ status: "error", message: "Error en el servidor: " + err.toString() });
  }
}

/**
 * Maneja peticiones HTTP POST (Guardado de información y subida de archivos)
 */
function doPost(e) {
  try {
    if (!e.postData || !e.postData.contents) {
      return makeJsonResponse({ status: "error", message: "No se recibieron datos en el cuerpo de la petición." });
    }
    
    // Parsear datos enviados en JSON desde el frontend
    var data = JSON.parse(e.postData.contents);
    
    var daneSede = data.daneSede;
    var municipio = data.municipio;
    var ieName = data.ieName;
    var SedeName = data.sedeName;
    var matricula = data.matricula || "";
    var fichaCatastral = data.fichaCatastral || "";
    
    if (!daneSede) {
      return makeJsonResponse({ status: "error", message: "Falta el código DANE de la Sede." });
    }
    
    // 1. Buscar y actualizar la información en Google Sheets
    var sheet = getMatriculaSheet();
    var sheetValues = sheet.getDataRange().getValues();
    var daneColIndex = 3; // Columna D (0-indexed)
    var rowToUpdate = -1;
    
    // Convertir código dane recibido a string para comparación limpia
    var searchDane = String(daneSede).trim();
    
    for (var i = 1; i < sheetValues.length; i++) {
      var rowDane = String(sheetValues[i][daneColIndex]).trim();
      if (rowDane === searchDane) {
        rowToUpdate = i + 1; // Convertir a 1-indexed row number
        break;
      }
    }
    
    if (rowToUpdate === -1) {
      return makeJsonResponse({ 
        status: "error", 
        message: "No se encontró una sede en la fila con el código DANE " + searchDane 
      });
    }
    
    // Actualizar columnas en la fila correspondiente:
    // Columna J (10): Matricula Inmobiliaria
    // Columna K (11): Ficha Catastral (Header en Excel: 'Ficha castral')
    sheet.getRange(rowToUpdate, 10).setValue(matricula);
    sheet.getRange(rowToUpdate, 11).setValue(fichaCatastral);
    
    // 2. Gestionar la estructura en Google Drive
    // Obtener la carpeta de la Sede Educativa (Estructura: Municipio -> I.E. -> Sede)
    var sedeFolder = getOrCreateSedeFolder(municipio, ieName, SedeName);
    var folderUrl = sedeFolder.getUrl();
    
    // Guardar el enlace de la carpeta de Drive en la Columna L (12)
    // Primero, asegurar que el encabezado existe en la columna L
    if (sheetValues[0].length < 12 || sheetValues[0][11] !== "Enlace Google Drive") {
      sheet.getRange(1, 12).setValue("Enlace Google Drive");
    }
    sheet.getRange(rowToUpdate, 12).setValue(folderUrl);
    
    // 3. Procesar y guardar archivos adjuntos en la carpeta de la sede
    var timestamp = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "yyyyMMdd_HHmmss");
    
    // Soporte de Matrícula
    if (data.fileMatricula && data.fileMatricula.data) {
      var matBlob = saveBase64File(
        data.fileMatricula.data, 
        data.fileMatricula.type, 
        "Soporte_Matricula_" + searchDane + "_" + timestamp + "_" + data.fileMatricula.name,
        sedeFolder
      );
    }
    
    // Soporte de Ficha Catastral
    if (data.fileCatastro && data.fileCatastro.data) {
      var catBlob = saveBase64File(
        data.fileCatastro.data, 
        data.fileCatastro.type, 
        "Soporte_Catastro_" + searchDane + "_" + timestamp + "_" + data.fileCatastro.name,
        sedeFolder
      );
    }
    
    // Sincronizar todos los cambios en la hoja de cálculo
    SpreadsheetApp.flush();
    
    return makeJsonResponse({ 
      status: "success", 
      message: "Registro guardado correctamente.", 
      folderUrl: folderUrl 
    });
    
  } catch (err) {
    return makeJsonResponse({ status: "error", message: "Error al procesar petición POST: " + err.toString() });
  }
}

/**
 * ==========================================================================
 * Funciones de Soporte e Integración de Datos
 * ==========================================================================
 */

// Obtiene la hoja MATRICULA
function getMatriculaSheet() {
  var ss;
  if (SPREADSHEET_ID) {
    ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  } else {
    ss = SpreadsheetApp.getActiveSpreadsheet();
  }
  
  if (!ss) {
    throw new Error("No se pudo conectar a la hoja de cálculo activa.");
  }
  
  var sheet = ss.getSheetByName("MATRICULA");
  if (!sheet) {
    throw new Error("No se encontró la pestaña 'MATRICULA' en la hoja de cálculo.");
  }
  return sheet;
}

// Busca los datos de una sede por código DANE en el Google Sheet
function findSedeInSheet(daneSede) {
  var sheet = getMatriculaSheet();
  var values = sheet.getDataRange().getValues();
  
  var daneColIndex = 3; // Columna D
  var searchDane = String(daneSede).trim();
  
  for (var i = 1; i < values.length; i++) {
    var rowDane = String(values[i][daneColIndex]).trim();
    if (rowDane === searchDane) {
      return {
        matricula: values[i][9],      // Columna J (Matricula Inmobiliaria)
        fichaCatastral: values[i][10]  // Columna K (Ficha castral)
      };
    }
  }
  return null;
}

// Crea la estructura de carpetas: Municipio -> I.E. -> Sede y devuelve la carpeta de la Sede
function getOrCreateSedeFolder(muniName, ieName, sedeName) {
  var rootFolder = getRootFolder();
  
  // Limpiar nombres para evitar caracteres prohibidos
  var cleanMuni = cleanFolderName(muniName);
  var cleanIe = cleanFolderName(ieName);
  var cleanSede = cleanFolderName(sedeName);
  
  // Municipio
  var muniFolder = getOrCreateSubFolder(rootFolder, cleanMuni);
  // Institución Educativa
  var ieFolder = getOrCreateSubFolder(muniFolder, cleanIe);
  // Sede Educativa
  var sedeFolder = getOrCreateSubFolder(ieFolder, cleanSede);
  
  return sedeFolder;
}

// Obtiene o crea la carpeta raíz del proyecto en Drive
function getRootFolder() {
  if (ROOT_FOLDER_ID) {
    try {
      return DriveApp.getFolderById(ROOT_FOLDER_ID);
    } catch (e) {
      Logger.log("ID de carpeta raíz inválido, usando carpeta por defecto en Drive raíz: " + e.toString());
    }
  }
  
  // Si no hay ID o falló el acceso, buscar o crear la carpeta "Registro_Matriculas_Sedes"
  return getOrCreateSubFolder(DriveApp.getRootFolder(), "Registro_Matriculas_Sedes");
}

// Función auxiliar para buscar o crear una subcarpeta
function getOrCreateSubFolder(parentFolder, folderName) {
  var folders = parentFolder.getFoldersByName(folderName);
  if (folders.hasNext()) {
    return folders.next();
  } else {
    return parentFolder.createFolder(folderName);
  }
}

// Guarda un archivo decodificando su contenido en Base64
function saveBase64File(base64Data, mimeType, fileName, folder) {
  var decodedBytes = Utilities.base64Decode(base64Data);
  var blob = Utilities.newBlob(decodedBytes, mimeType, fileName);
  var file = folder.createFile(blob);
  return file;
}

// Limpia caracteres no permitidos en nombres de carpetas
function cleanFolderName(name) {
  if (!name) return "Sin_Nombre";
  return name.toString().trim()
             .replace(/[\/\\\:\*\?\"\<\>\|]/g, "_") // Reemplazar caracteres especiales de ruta
             .replace(/\r?\n|\r/g, " ");            // Quitar saltos de línea
}

// Genera una respuesta formateada en JSON con cabeceras CORS
function makeJsonResponse(data) {
  return ContentService.createTextOutput(JSON.stringify(data))
                       .setMimeType(ContentService.MimeType.JSON);
}
