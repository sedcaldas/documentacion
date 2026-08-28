/**
 * ==========================================================================
 * Lógica del Frontend - Registro de Matrículas y Fichas Catastrales
 * ==========================================================================
 */

// Variables de Estado de la Aplicación
let appTreeData = null; // Árbol cargado desde data.json
let selectedSede = null; // Objeto de la sede educativa seleccionada
let filesToUpload = {
  matricula: null,
  catastro: null
};

// Configuración de la API (Sincronizada con localStorage o config.js)
let API_URL = localStorage.getItem('gas_api_url') || CONFIG.API_URL || '';

// Elementos del DOM
const elSettingsBtn = document.getElementById('btn-settings');
const elSettingsPanel = document.getElementById('settings-panel');
const elCloseSettingsBtn = document.getElementById('btn-close-settings');
const elSaveSettingsBtn = document.getElementById('btn-save-settings');
const elTestConnectionBtn = document.getElementById('btn-test-connection');
const elApiUrlInput = document.getElementById('input-api-url');
const elApiStatus = document.getElementById('api-status');

const elTabCascade = document.getElementById('tab-cascade');
const elTabSearch = document.getElementById('tab-search');
const elContentCascade = document.getElementById('content-cascade');
const elContentSearch = document.getElementById('content-search');

const elSelectMuni = document.getElementById('select-muni');
const elSelectIE = document.getElementById('select-ie');
const elSelectSede = document.getElementById('select-sede');

const elSearchInput = document.getElementById('search-input');
const elSearchResults = document.getElementById('search-results');
const elClearSearchBtn = document.getElementById('btn-clear-search');

const elSedeInfoCard = document.getElementById('sede-info-card');
const elInfoSedeName = document.getElementById('info-sede-name');
const elInfoSedeDane = document.getElementById('info-sede-dane');
const elInfoMuniVal = document.getElementById('info-muni-val');
const elInfoIeVal = document.getElementById('info-ie-val');
const elInfoDirVal = document.getElementById('info-dir-val');
const elInfoZonaVal = document.getElementById('info-zona-val');

const elPredioForm = document.getElementById('predio-form');
const elInputMatricula = document.getElementById('input-matricula');
const elInputCatastro = document.getElementById('input-catastro');
const elSubmitBtn = document.getElementById('btn-submit');
const elStatusBanner = document.getElementById('status-banner');

// Dropzones y Carga de Archivos
const elDropzoneMatricula = document.getElementById('dropzone-matricula');
const elFileMatricula = document.getElementById('file-matricula');
const elFileInfoMatricula = document.getElementById('file-info-matricula');
const elRemoveMatriculaBtn = document.getElementById('btn-remove-matricula');

const elDropzoneCatastro = document.getElementById('dropzone-catastro');
const elFileCatastro = document.getElementById('file-catastro');
const elFileInfoCatastro = document.getElementById('file-info-catastro');
const elRemoveCatastroBtn = document.getElementById('btn-remove-catastro');

// Modal de Éxito
const elSuccessModal = document.getElementById('success-modal');
const elModalSedeName = document.getElementById('modal-sede-name');
const elModalMatriculaVal = document.getElementById('modal-matricula-val');
const elModalCatastroVal = document.getElementById('modal-catastro-val');
const elOpenDriveBtn = document.getElementById('btn-open-drive');
const elCloseModalBtn = document.getElementById('btn-close-modal');

/**
 * ==========================================================================
 * Inicialización y Carga de Datos
 * ==========================================================================
 */
document.addEventListener('DOMContentLoaded', () => {
  // Inicializar Iconos Lucide
  lucide.createIcons();

  // Cargar URL de la API en la interfaz de configuración
  elApiUrlInput.value = API_URL;
  updateApiStatusIndicator();

  // Cargar Base de Datos data.json
  loadTreeData();

  // Configurar Eventos
  setupEventListeners();
});

// Actualiza el indicador de conexión visualmente
function updateApiStatusIndicator() {
  if (!API_URL) {
    elApiStatus.className = 'badge badge-error';
    elApiStatus.innerHTML = '<i data-lucide="circle-dot"></i> Sin Configurar';
  } else {
    elApiStatus.className = 'badge badge-warning';
    elApiStatus.innerHTML = '<i data-lucide="circle-dot"></i> Conectado (Sin verificar)';
  }
  lucide.createIcons();
}

// Carga la información de data.json
async function loadTreeData() {
  try {
    const response = await fetch('data.json');
    if (!response.ok) throw new Error('No se pudo cargar la base de datos de sedes.');
    appTreeData = await response.ok ? await response.json() : null;
    
    if (appTreeData) {
      populateMunicipios();
    }
  } catch (error) {
    console.error(error);
    showStatus('Error al cargar la lista de sedes desde el servidor.', 'error');
  }
}

// Llena el dropdown de Municipios
function populateMunicipios() {
  elSelectMuni.innerHTML = '<option value="">-- Seleccione un Municipio --</option>';
  const sortedMunis = Object.keys(appTreeData).sort();
  
  sortedMunis.forEach(muni => {
    const option = document.createElement('option');
    option.value = muni;
    option.textContent = muni;
    elSelectMuni.appendChild(option);
  });
}

/**
 * ==========================================================================
 * Lógica de Eventos y Event Listeners
 * ==========================================================================
 */
function setupEventListeners() {
  // Panel de Configuración
  elSettingsBtn.addEventListener('click', () => elSettingsPanel.classList.toggle('hidden'));
  elCloseSettingsBtn.addEventListener('click', () => elSettingsPanel.classList.add('hidden'));
  
  elSaveSettingsBtn.addEventListener('click', () => {
    API_URL = elApiUrlInput.value.trim();
    localStorage.setItem('gas_api_url', API_URL);
    updateApiStatusIndicator();
    elSettingsPanel.classList.add('hidden');
    showStatus('Configuración guardada localmente.', 'info');
    
    // Si hay una sede seleccionada, recargar sus datos con la nueva API
    if (selectedSede) {
      loadSedeCurrentData(selectedSede.dane);
    }
  });

  elTestConnectionBtn.addEventListener('click', testApiConnection);

  // Navegación por Pestañas (Tabs)
  elTabCascade.addEventListener('click', () => switchTab('cascade'));
  elTabSearch.addEventListener('click', () => switchTab('search'));

  // Selección en Cascada
  elSelectMuni.addEventListener('change', handleMuniChange);
  elSelectIE.addEventListener('change', handleIeChange);
  elSelectSede.addEventListener('change', handleSedeSelectChange);

  // Búsqueda Directa
  elSearchInput.addEventListener('input', handleSearchInput);
  elClearSearchBtn.addEventListener('click', clearSearchBox);
  
  // Cerrar lista de búsqueda al hacer clic por fuera
  document.addEventListener('click', (e) => {
    if (!elSearchInput.contains(e.target) && !elSearchResults.contains(e.target)) {
      elSearchResults.classList.add('hidden');
    }
  });

  // Eventos de Arrastre para Archivos (Drag & Drop)
  setupDragAndDrop(elDropzoneMatricula, elFileMatricula, 'matricula');
  setupDragAndDrop(elDropzoneCatastro, elFileCatastro, 'catastro');

  // Remoción de archivos
  elRemoveMatriculaBtn.addEventListener('click', () => removeFile('matricula'));
  elRemoveCatastroBtn.addEventListener('click', () => removeFile('catastro'));

  // Formulario y Modal
  elPredioForm.addEventListener('submit', handleFormSubmit);
  elCloseModalBtn.addEventListener('click', () => elSuccessModal.classList.add('hidden'));
}

/**
 * ==========================================================================
 * Conexión con el Servidor (Google Apps Script Web App)
 * ==========================================================================
 */
async function testApiConnection() {
  if (!API_URL) {
    showStatus('Por favor, configure la URL de la API primero.', 'error');
    return;
  }

  elTestConnectionBtn.disabled = true;
  elTestConnectionBtn.textContent = 'Probando...';
  
  try {
    const testUrl = `${API_URL}?action=test`;
    const response = await fetch(testUrl, { method: 'GET', mode: 'cors' });
    
    if (!response.ok) throw new Error('Respuesta de red no válida');
    const data = await response.json();
    
    if (data && data.status === 'ok') {
      elApiStatus.className = 'badge badge-success';
      elApiStatus.innerHTML = '<i data-lucide="check-circle-2"></i> Conexión Exitosa';
      showStatus('Conexión con Google Sheets verificada correctamente.', 'success');
    } else {
      throw new Error(data.message || 'Error en respuesta');
    }
  } catch (error) {
    console.error(error);
    elApiStatus.className = 'badge badge-error';
    elApiStatus.innerHTML = '<i data-lucide="circle-dot"></i> Error de Conexión';
    showStatus('No se pudo conectar con el Google Apps Script. Verifique la URL y los permisos.', 'error');
  } finally {
    elTestConnectionBtn.disabled = false;
    elTestConnectionBtn.textContent = 'Probar Conexión';
    lucide.createIcons();
  }
}

// Carga los datos existentes en la hoja de cálculo para la Sede seleccionada
async function loadSedeCurrentData(daneSede) {
  if (!API_URL) return;

  // Deshabilitar campos temporalmente mientras carga
  toggleFormInputs(false);
  showStatus('Cargando registros actuales de la sede en Google Sheets...', 'info');

  try {
    const getUrl = `${API_URL}?action=getSede&daneSede=${daneSede}`;
    const response = await fetch(getUrl, { method: 'GET', mode: 'cors' });
    
    if (!response.ok) throw new Error('Error al cargar datos existentes');
    const res = await response.json();
    
    if (res.status === 'success' && res.data) {
      elInputMatricula.value = res.data.matricula || '';
      elInputCatastro.value = res.data.fichaCatastral || '';
      showStatus('Datos preexistentes cargados desde Google Sheets.', 'success');
    } else {
      // Si no hay datos, vaciar campos
      elInputMatricula.value = '';
      elInputCatastro.value = '';
      hideStatus();
    }
  } catch (error) {
    console.error('Error al obtener datos:', error);
    showStatus('No se pudieron recuperar datos preexistentes. Se puede registrar nueva información.', 'warning');
    elInputMatricula.value = '';
    elInputCatastro.value = '';
  } finally {
    toggleFormInputs(true);
  }
}

/**
 * ==========================================================================
 * Lógica del Control de Dropdowns en Cascada
 * ==========================================================================
 */
function handleMuniChange() {
  const muni = elSelectMuni.value;
  
  // Limpiar y deshabilitar dropdowns hijos
  elSelectIE.innerHTML = '<option value="">-- Seleccione una Institución Educativa --</option>';
  elSelectIE.disabled = true;
  elSelectSede.innerHTML = '<option value="">-- Seleccione una Sede Educativa --</option>';
  elSelectSede.disabled = true;
  
  resetSelectedSede();

  if (muni) {
    const sortedIEs = Object.keys(appTreeData[muni]).sort();
    sortedIEs.forEach(ieKey => {
      const option = document.createElement('option');
      option.value = ieKey;
      option.textContent = ieKey; // Contiene "Nombre IE (Código DANE)"
      elSelectIE.appendChild(option);
    });
    elSelectIE.disabled = false;
  }
}

function handleIeChange() {
  const muni = elSelectMuni.value;
  const ieKey = elSelectIE.value;
  
  elSelectSede.innerHTML = '<option value="">-- Seleccione una Sede Educativa --</option>';
  elSelectSede.disabled = true;
  
  resetSelectedSede();

  if (muni && ieKey) {
    const sedes = appTreeData[muni][ieKey].sedes;
    // Ordenar sedes por nombre
    const sortedSedes = [...sedes].sort((a, b) => a.name.localeCompare(b.name));
    
    sortedSedes.forEach(sede => {
      const option = document.createElement('option');
      option.value = sede.dane;
      option.textContent = `${sede.name} (DANE: ${sede.dane})`;
      elSelectSede.appendChild(option);
    });
    elSelectSede.disabled = false;
  }
}

function handleSedeSelectChange() {
  const muni = elSelectMuni.value;
  const ieKey = elSelectIE.value;
  const daneSede = elSelectSede.value;

  if (muni && ieKey && daneSede) {
    const ieObj = appTreeData[muni][ieKey];
    const sedeObj = ieObj.sedes.find(s => s.dane === daneSede);
    
    if (sedeObj) {
      selectSede({
        dane: sedeObj.dane,
        name: sedeObj.name,
        municipio: muni,
        ieName: ieObj.name,
        ieDane: ieObj.dane,
        direccion: sedeObj.direccion,
        zona: sedeObj.zona,
        sector: sedeObj.sector
      });
    }
  } else {
    resetSelectedSede();
  }
}

/**
 * ==========================================================================
 * Lógica de la Búsqueda Directa (Autocomplete)
 * ==========================================================================
 */
function handleSearchInput() {
  const query = elSearchInput.value.trim().toLowerCase();
  
  if (query.length < 2) {
    elSearchResults.classList.add('hidden');
    elClearSearchBtn.style.display = 'none';
    return;
  }
  
  elClearSearchBtn.style.display = 'block';
  
  const matches = [];
  const maxResults = 10;
  
  // Buscar en toda la estructura de datos
  for (const muni in appTreeData) {
    for (const ieKey in appTreeData[muni]) {
      const ieObj = appTreeData[muni][ieKey];
      
      for (const sede of ieObj.sedes) {
        const isSedeNameMatch = sede.name.toLowerCase().includes(query);
        const isSedeDaneMatch = sede.dane.includes(query);
        const isIeNameMatch = ieObj.name.toLowerCase().includes(query);
        const isIeDaneMatch = ieObj.dane.includes(query);
        
        if (isSedeNameMatch || isSedeDaneMatch || isIeNameMatch || isIeDaneMatch) {
          matches.push({
            dane: sede.dane,
            name: sede.name,
            municipio: muni,
            ieName: ieObj.name,
            ieDane: ieObj.dane,
            direccion: sede.direccion,
            zona: sede.zona,
            sector: sede.sector
          });
          
          if (matches.length >= maxResults) break;
        }
      }
      if (matches.length >= maxResults) break;
    }
    if (matches.length >= maxResults) break;
  }
  
  renderSearchResults(matches);
}

function renderSearchResults(results) {
  elSearchResults.innerHTML = '';
  
  if (results.length === 0) {
    elSearchResults.innerHTML = '<div class="no-results">No se encontraron sedes coincidentes</div>';
    elSearchResults.classList.remove('hidden');
    return;
  }
  
  results.forEach(item => {
    const div = document.createElement('div');
    div.className = 'result-item';
    div.innerHTML = `
      <span class="result-title">${item.name}</span>
      <span class="result-sub">
        <span>IE: ${item.ieName}</span>
        <span>DANE Sede: <strong>${item.dane}</strong></span>
      </span>
      <span class="result-sub">
        <span class="result-muni">${item.municipio}</span>
        <span>Zona: ${item.zona}</span>
      </span>
    `;
    
    div.addEventListener('click', () => {
      selectSede(item);
      elSearchResults.classList.add('hidden');
      elSearchInput.value = item.name;
    });
    
    elSearchResults.appendChild(div);
  });
  
  elSearchResults.classList.remove('hidden');
}

function clearSearchBox() {
  elSearchInput.value = '';
  elClearSearchBtn.style.display = 'none';
  elSearchResults.classList.add('hidden');
  resetSelectedSede();
}

/**
 * ==========================================================================
 * Operaciones y Estados de Sede
 * ==========================================================================
 */
function selectSede(sede) {
  selectedSede = sede;
  
  // Mostrar Tarjeta de Información
  elInfoSedeName.textContent = sede.name;
  elInfoSedeDane.textContent = `DANE Sede: ${sede.dane}`;
  elInfoMuniVal.textContent = sede.municipio;
  elInfoIeVal.textContent = `${sede.ieName} (${sede.ieDane || 'Sin DANE IE'})`;
  elInfoDirVal.textContent = sede.direccion || 'No especificada';
  elInfoZonaVal.textContent = `${sede.zona} / ${sede.sector}`;
  elSedeInfoCard.classList.remove('hidden');

  // Habilitar Formulario
  elPredioForm.classList.remove('disabled-form');
  toggleFormInputs(true);
  
  // Limpiar archivos anteriores
  removeFile('matricula');
  removeFile('catastro');

  // Cargar datos existentes desde Sheets (en línea)
  loadSedeCurrentData(sede.dane);
}

function resetSelectedSede() {
  selectedSede = null;
  elSedeInfoCard.classList.add('hidden');
  elPredioForm.classList.add('disabled-form');
  toggleFormInputs(false);
  elInputMatricula.value = '';
  elInputCatastro.value = '';
  removeFile('matricula');
  removeFile('catastro');
  hideStatus();
}

function toggleFormInputs(enabled) {
  elInputMatricula.disabled = !enabled;
  elInputCatastro.disabled = !enabled;
  elFileMatricula.disabled = !enabled;
  elFileCatastro.disabled = !enabled;
  elSubmitBtn.disabled = !enabled;
}

function switchTab(tab) {
  if (tab === 'cascade') {
    elTabCascade.classList.add('active');
    elTabSearch.classList.remove('active');
    elContentCascade.classList.add('active-content');
    elContentCascade.classList.remove('hidden');
    elContentSearch.classList.add('hidden');
    elContentSearch.classList.remove('active-content');
    
    // Reset inputs en cascada
    elSelectMuni.value = '';
    handleMuniChange();
  } else {
    elTabCascade.classList.remove('active');
    elTabSearch.classList.add('active');
    elContentCascade.classList.add('hidden');
    elContentCascade.classList.remove('active-content');
    elContentSearch.classList.add('active-content');
    elContentSearch.classList.remove('hidden');
    
    // Reset de búsqueda directa
    clearSearchBox();
  }
}

/**
 * ==========================================================================
 * Gestión de Carga de Archivos (Drag and Drop / Inputs)
 * ==========================================================================
 */
function setupDragAndDrop(dropzone, input, type) {
  // Disparar click en input oculto al hacer click en el dropzone
  dropzone.addEventListener('click', (e) => {
    // Solo disparar si no se hizo click en el botón de borrar
    if (!e.target.classList.contains('btn-remove-file') && !e.target.closest('.file-info')) {
      input.click();
    }
  });

  // Cambiar estilos al arrastrar archivos
  ['dragenter', 'dragover'].forEach(eventName => {
    dropzone.addEventListener(eventName, (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (!input.disabled) {
        dropzone.classList.add('dragover');
      }
    }, false);
  });

  ['dragleave', 'drop'].forEach(eventName => {
    dropzone.addEventListener(eventName, (e) => {
      e.preventDefault();
      e.stopPropagation();
      dropzone.classList.remove('dragover');
    }, false);
  });

  // Capturar archivo soltado
  dropzone.addEventListener('drop', (e) => {
    if (input.disabled) return;
    const dt = e.dataTransfer;
    const files = dt.files;
    if (files.length > 0) {
      handleFileSelected(files[0], type);
    }
  });

  // Capturar archivo desde el input convencional
  input.addEventListener('change', () => {
    if (input.files.length > 0) {
      handleFileSelected(input.files[0], type);
    }
  });
}

function handleFileSelected(file, type) {
  // Validaciones
  const maxBytes = 10 * 1024 * 1024; // 10MB
  if (file.size > maxBytes) {
    showStatus(`El archivo seleccionado para ${type} excede el límite de 10MB.`, 'error');
    return;
  }

  // Guardar archivo en el estado
  filesToUpload[type] = file;

  // Actualizar UI
  const elInfo = type === 'matricula' ? elFileInfoMatricula : elFileInfoCatastro;
  const elZone = type === 'matricula' ? elDropzoneMatricula : elDropzoneCatastro;
  
  elZone.querySelector('.dropzone-content').classList.add('hidden');
  elInfo.querySelector('.file-name').textContent = file.name;
  elInfo.querySelector('.file-size').textContent = formatBytes(file.size);
  elInfo.classList.remove('hidden');
  
  hideStatus();
}

function removeFile(type) {
  filesToUpload[type] = null;
  
  const elInfo = type === 'matricula' ? elFileInfoMatricula : elFileInfoCatastro;
  const elZone = type === 'matricula' ? elDropzoneMatricula : elDropzoneCatastro;
  const elInput = type === 'matricula' ? elFileMatricula : elFileCatastro;

  elInput.value = ''; // Reset input
  elInfo.classList.add('hidden');
  elZone.querySelector('.dropzone-content').classList.remove('hidden');
}

function formatBytes(bytes, decimals = 2) {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
}

/**
 * ==========================================================================
 * Envío y Registro del Formulario
 * ==========================================================================
 */
async function handleFormSubmit(e) {
  e.preventDefault();

  if (!selectedSede) {
    showStatus('Debe seleccionar una Sede Educativa antes de enviar.', 'error');
    return;
  }

  const matriculaVal = elInputMatricula.value.trim();
  const catastroVal = elInputCatastro.value.trim();

  if (!matriculaVal && !catastroVal) {
    showStatus('Debe ingresar al menos un dato: Número de Matrícula Inmobiliaria y/o Ficha Catastral.', 'error');
    return;
  }

  if (!API_URL) {
    showStatus('Por favor, configure la URL del Google Apps Script en el botón de ajustes de la esquina superior derecha.', 'error');
    elSettingsPanel.classList.remove('hidden');
    return;
  }

  // Activar estado de carga
  setSubmittingState(true);
  showStatus('Procesando archivos y registrando datos en Google Sheets...', 'info');

  try {
    // Procesar archivos a Base64 si se cargaron
    let fileMatData = null;
    let fileCatData = null;

    if (filesToUpload.matricula) {
      showStatus('Codificando documento de soporte de Matrícula...', 'info');
      fileMatData = await convertFileToBase64(filesToUpload.matricula);
    }

    if (filesToUpload.catastro) {
      showStatus('Codificando documento de soporte Catastral...', 'info');
      fileCatData = await convertFileToBase64(filesToUpload.catastro);
    }

    // Preparar el cuerpo del envío
    const payload = {
      daneSede: selectedSede.dane,
      municipio: selectedSede.municipio,
      ieName: selectedSede.ieName,
      sedeName: selectedSede.name,
      matricula: matriculaVal,
      fichaCatastral: catastroVal,
      fileMatricula: fileMatData, // { name, type, data } o null
      fileCatastro: fileCatData    // { name, type, data } o null
    };

    showStatus('Enviando datos al Google Sheet y subiendo archivos a Drive...', 'info');

    // Realizar la petición POST
    const response = await fetch(API_URL, {
      method: 'POST',
      mode: 'cors',
      // No especificamos Content-Type para enviar un Simple Request y evitar problemas de CORS preflight (OPTIONS)
      body: JSON.stringify(payload)
    });

    if (!response.ok) throw new Error('Respuesta del servidor no exitosa');
    
    const result = await response.json();

    if (result.status === 'success') {
      showStatus('¡Datos registrados correctamente!', 'success');
      
      // Mostrar modal de éxito
      showSuccessModal(result.folderUrl);
      
      // Limpiar archivos subidos en el formulario
      removeFile('matricula');
      removeFile('catastro');
    } else {
      throw new Error(result.message || 'Error desconocido del servidor');
    }

  } catch (error) {
    console.error('Error al registrar datos:', error);
    showStatus(`Error al registrar la información: ${error.message}. Por favor, intente de nuevo.`, 'error');
  } finally {
    setSubmittingState(false);
  }
}

// Cambia el estado visual del botón de envío al guardar
function setSubmittingState(isSubmitting) {
  if (isSubmitting) {
    elSubmitBtn.disabled = true;
    elSubmitBtn.innerHTML = '<i data-lucide="loader" class="spin"></i> Procesando...';
    toggleFormInputs(false);
  } else {
    elSubmitBtn.disabled = false;
    elSubmitBtn.innerHTML = '<i data-lucide="save"></i> Registrar Información';
    toggleFormInputs(true);
  }
  lucide.createIcons();
}

// Convierte un archivo a base64 de manera asíncrona
function convertFileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      // FileReader retorna el formato "data:mime/type;base64,CONTENIDO_BASE64"
      // Necesitamos separar la cabecera del contenido Base64 puro
      const resultStr = reader.result;
      const commaIndex = resultStr.indexOf(',');
      const base64Data = resultStr.substring(commaIndex + 1);
      
      resolve({
        name: file.name,
        type: file.type || 'application/octet-stream',
        data: base64Data
      });
    };
    reader.onerror = error => reject(error);
  });
}

function showSuccessModal(driveFolderUrl) {
  elModalSedeName.textContent = selectedSede.name;
  elModalMatriculaVal.textContent = elInputMatricula.value.trim() || 'No registrada';
  elModalCatastroVal.textContent = elInputCatastro.value.trim() || 'No registrada';

  if (driveFolderUrl) {
    elOpenDriveBtn.href = driveFolderUrl;
    elOpenDriveBtn.classList.remove('hidden');
  } else {
    elOpenDriveBtn.classList.add('hidden');
  }

  elSuccessModal.classList.remove('hidden');
  lucide.createIcons();
}

/**
 * ==========================================================================
 * Banners de Estado Visuales
 * ==========================================================================
 */
function showStatus(message, type = 'info') {
  elStatusBanner.className = 'status-banner';
  
  let iconName = 'info';
  if (type === 'success') {
    elStatusBanner.classList.add('banner-success');
    iconName = 'check-circle-2';
  } else if (type === 'error') {
    elStatusBanner.classList.add('banner-error');
    iconName = 'alert-triangle';
  } else if (type === 'warning') {
    elStatusBanner.classList.add('banner-warning');
    iconName = 'alert-circle';
  } else {
    elStatusBanner.classList.add('banner-info');
  }

  const iconEl = elStatusBanner.querySelector('.banner-icon');
  iconEl.setAttribute('data-lucide', iconName);
  
  elStatusBanner.querySelector('.banner-message').textContent = message;
  elStatusBanner.classList.remove('hidden');
  
  lucide.createIcons();
}

function hideStatus() {
  elStatusBanner.classList.add('hidden');
}
