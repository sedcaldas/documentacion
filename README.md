# Sistema de Registro de Matrícula Inmobiliaria y Catastro - Sedes Educativas

Esta es una aplicación web interactiva y responsiva diseñada para facilitar el registro en línea de la **Matrícula Inmobiliaria** y/o la **Ficha Catastral** de las sedes educativas del departamento. La aplicación funciona de manera sincronizada con una hoja de cálculo de Google Sheets y organiza los documentos de soporte en carpetas estructuradas en Google Drive.

---

## 🚀 Características
*   **Carga Instantánea y Funcionamiento Veloz**: Gracias a una base de datos local precompilada (`data.json`) de 26 municipios, 192 instituciones educativas (I.E.) y 1,021 sedes, las opciones se cargan de forma inmediata en el navegador.
*   **Búsqueda Dual**:
    1.  **Búsqueda en Cascada**: Selección guiada paso a paso: `Municipio` ➔ `I.E.` ➔ `Sede`.
    2.  **Búsqueda Directa**: Buscador con autocompletado inteligente que busca por nombre de la sede, de la I.E. o códigos DANE.
*   **Visualización en Línea**: Al seleccionar una sede, la aplicación consulta a Google Sheets en tiempo real y muestra los valores de Matrícula Inmobiliaria y Ficha Catastral ya registrados (si existen).
*   **Subida Organizada a Google Drive**: Permite arrastrar (drag and drop) o seleccionar archivos de soporte (PDF o Imágenes de hasta 10MB) que se guardan en Google Drive respetando estrictamente la jerarquía:
    `Raíz` ➔ `Municipio` ➔ `Nombre Institución Educativa` ➔ `Nombre Sede`.
*   **Enlace Directo**: Guarda automáticamente el enlace de la carpeta de Drive creada para cada sede directamente en el Google Sheet.
*   **Configuración Dinámica**: Panel de configuración en caliente (icono de engranaje) para cambiar o probar la URL del script en cualquier momento sin necesidad de recompilar el código.
*   **Diseño Premium y Responsivo**: Interfaz moderna de estilo *Glassmorphism* optimizada para su uso en computadores de escritorio, tabletas y teléfonos móviles.

---

## 📁 Estructura del Proyecto

*   [`index.html`](file:///c:/Users/hadiaz/Downloads/Matricula/index.html): Estructura del formulario, las pestañas de navegación y los modales de éxito.
*   [`styles.css`](file:///c:/Users/hadiaz/Downloads/Matricula/styles.css): Diseño visual responsivo, colores, tipografías e interacciones animadas.
*   [`app.js`](file:///c:/Users/hadiaz/Downloads/Matricula/app.js): Lógica de control del frontend, manejo de archivos en Base64, autocompletado de búsquedas y peticiones a la API.
*   [`config.js`](file:///c:/Users/hadiaz/Downloads/Matricula/config.js): Archivo de configuración global para establecer la URL de producción del Web App.
*   [`data.json`](file:///c:/Users/hadiaz/Downloads/Matricula/data.json): Archivo de datos jerárquicos de sedes extraído de la planilla Excel.
*   [`google-apps-script.js`](file:///c:/Users/hadiaz/Downloads/Matricula/google-apps-script.js): Código fuente del backend para copiar en Google Apps Script.

---

## 🛠️ Guía de Instalación y Despliegue

### Paso 1: Configurar el Google Sheets
1.  Suba el archivo de Excel `fctMatricula-documentación.xlsx` a su **Google Drive**.
2.  Abra el archivo en Google Drive. Se abrirá en formato de vista previa de Excel.
3.  Vaya al menú **Archivo ➔ Guardar como Google Sheets (Guardar como Hoja de cálculo de Google)**.
    > [!IMPORTANT]
    > Este paso es obligatorio. Google Apps Script **solo** funciona con el formato nativo de Google Sheets, no directamente con archivos `.xlsx`.
4.  Asegúrese de que la pestaña principal de datos conserve el nombre exacto de **`MATRICULA`**.

### Paso 2: Configurar Google Apps Script (Backend)
1.  En su nueva hoja de Google Sheets, vaya al menú superior **Extensiones ➔ Apps Script**.
2.  Borre todo el código de prueba que aparece en el editor por defecto (normalmente en el archivo llamado `Código.gs`).
3.  Abra el archivo [`google-apps-script.js`](file:///c:/Users/hadiaz/Downloads/Matricula/google-apps-script.js) de este proyecto, copie todo su contenido y péguelo en el editor de Apps Script.
4.  *(Opcional)* Cree una carpeta vacía en su Google Drive donde desee almacenar todos los soportes de matrícula y catastro. Copie el ID de esa carpeta (es la cadena de caracteres al final de la URL de la carpeta en Drive) y péguelo en la variable `ROOT_FOLDER_ID` al inicio del script. Si la deja vacía `""`, el script creará automáticamente una carpeta llamada `"Registro_Matriculas_Sedes"` en la raíz de su Google Drive.
5.  Guarde los cambios en el editor haciendo clic en el icono del **Disco**.

### Paso 3: Publicar el Web App (Apps Script)
Para que la aplicación web pueda comunicarse con Google Sheets, debe publicar el script como una Aplicación Web:
1.  Haga clic en el botón superior azul **Implementar ➔ Nueva implementación**.
2.  Haga clic en el icono del **Engranaje** al lado de "Seleccionar tipo" y elija **Aplicación web**.
3.  Configure los siguientes campos obligatorios:
    *   **Descripción**: Escriba `API Predios Educativos` (o lo que prefiera).
    *   **Ejecutar como**: Seleccione **Yo (su_correo@gmail.com)**.
    *   **Quién tiene acceso**: Seleccione **Cualquiera** (o *Anyone* en inglés).
    > [!IMPORTANT]
    > Debe seleccionar **Cualquiera** para permitir que el frontend de GitHub Pages pueda enviar peticiones de registro. Esto no expone su cuenta de Google, solo ejecuta la lógica del script configurada.
4.  Haga clic en **Implementar**.
5.  Si es la primera vez, Google le solicitará autorizar permisos. Haga clic en **Autorizar acceso**, seleccione su cuenta de Google, haga clic en **Configuración Avanzada** (abajo a la izquierda) y luego haga clic en **Ir a Proyecto (no seguro)**. Finalmente, haga clic en **Permitir**.
6.  Una vez completada la implementación, copie la **URL de la aplicación web** generada (tiene un formato como `https://script.google.com/macros/s/AKfycbz.../exec`).

### Paso 4: Configurar la URL en el Frontend
Tiene dos formas de conectar su frontend con la API de Google Apps Script:

#### Opción A: Configuración de Producción (Recomendada)
1.  Abra el archivo [`config.js`](file:///c:/Users/hadiaz/Downloads/Matricula/config.js) de este proyecto en su editor.
2.  Pegue la URL copiada en la propiedad `API_URL`. Ejemplo:
    ```javascript
    const CONFIG = {
      API_URL: "https://script.google.com/macros/s/AKfycbxxxxxxxxx/exec"
    };
    ```
3.  Guarde el archivo. De esta forma, cualquier persona que entre a la web usará esa URL de forma predeterminada.

#### Opción B: Configuración Dinámica en Caliente (Ideal para pruebas rápidas)
1.  Abra la aplicación web en su navegador.
2.  Haga clic en el icono del **Engranaje** ⚙️ en la esquina superior derecha.
3.  Pegue la URL del Web App de Apps Script en la casilla y haga clic en **Guardar**. Esta URL se guardará de forma local en su navegador (`localStorage`).
4.  Haga clic en **Probar Conexión** para verificar si la comunicación es correcta.

---

## 🌐 Publicación en GitHub Pages (github.io)

Para publicar la aplicación web de forma gratuita en GitHub Pages, siga estos pasos:

1.  Cree una cuenta en [GitHub](https://github.com/) si aún no la tiene.
2.  Cree un nuevo repositorio público con el nombre que prefiera (por ejemplo, `matricula-predios`).
3.  Suba los siguientes archivos de su proyecto al repositorio:
    *   `index.html`
    *   `styles.css`
    *   `app.js`
    *   `config.js` *(con la URL de su API configurada)*
    *   `data.json`
4.  Una vez subidos los archivos, vaya a la pestaña **Settings** (Configuración) de su repositorio en GitHub.
5.  En el menú lateral izquierdo, busque la sección **Code and automation** y haga clic en **Pages**.
6.  Bajo la sección **Build and deployment**:
    *   **Source**: Seleccione **Deploy from a branch**.
    *   **Branch**: Seleccione la rama principal (suele ser `main` o `master`) y la carpeta `/ (root)`.
7.  Haga clic en **Save** (Guardar).
8.  Espere aproximadamente de 1 a 2 minutos. GitHub generará un enlace público en la parte superior de esa misma sección. El formato será:
    `https://[su-nombre-de-usuario].github.io/[nombre-del-repositorio]/`
9.  Abra ese enlace. ¡Su aplicación ya está funcionando en línea y disponible en internet!
