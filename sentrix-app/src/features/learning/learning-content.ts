export type TechnicalTerm = {
  id: string
  acronym: string
  name: string
  category: string
  definition: string
  example: string
  diagram: string[]
  tip: string
}

export type QuickGuideStep = {
  id: string
  title: string
  detail: string
}

export type QuickGuide = {
  id: string
  title: string
  category: string
  duration: string
  summary: string
  materials: string[]
  steps: QuickGuideStep[]
  safetyNote?: string
}

export const technicalTerms: TechnicalTerm[] = [
  {
    id: "poe",
    acronym: "PoE",
    name: "Power over Ethernet",
    category: "Red",
    definition: "Lleva energía y datos por un mismo cable de red hacia un equipo compatible.",
    example: "Un cable UTP lleva datos y energía desde un switch PoE hasta una cámara compatible.",
    diagram: ["Switch PoE", "Cable de red", "Cámara IP"],
    tip: "Confirma que el presupuesto de potencia del switch alcance para todas las cámaras conectadas.",
  },
  {
    id: "nvr",
    acronym: "NVR",
    name: "Network Video Recorder",
    category: "Grabación",
    definition: "Graba y organiza video de cámaras IP que se comunican por una red.",
    example: "Las cámaras envían sus transmisiones al NVR para verlas en vivo o reproducirlas después.",
    diagram: ["Cámaras IP", "Red", "NVR", "Monitor"],
    tip: "Revisa que cada cámara quede agregada al canal correcto y que el disco esté grabando.",
  },
  {
    id: "dvr",
    acronym: "DVR",
    name: "Digital Video Recorder",
    category: "Grabación",
    definition: "Recibe y graba las señales de video de cámaras analógicas, normalmente por coaxial.",
    example: "Una cámara analógica se conecta al DVR y este guarda el video en su disco.",
    diagram: ["Cámara analógica", "Coaxial", "DVR", "Disco"],
    tip: "Comprueba el formato de video y el tipo de cable antes de reemplazar equipos.",
  },
  {
    id: "onvif",
    acronym: "ONVIF",
    name: "Estándar de interoperabilidad de video",
    category: "Red",
    definition: "Facilita que equipos de videovigilancia de distintos fabricantes trabajen juntos.",
    example: "Un NVR puede detectar una cámara compatible y añadirla a la red.",
    diagram: ["Cámara", "Perfil compatible", "NVR"],
    tip: "La compatibilidad depende del perfil, las funciones soportadas y el firmware de ambos equipos.",
  },
  {
    id: "ir",
    acronym: "IR",
    name: "Infrarrojo",
    category: "Imagen",
    definition: "Ilumina la escena con luz no visible para ayudar a la cámara a ver en la oscuridad.",
    example: "Al bajar la luz ambiente, los LED infrarrojos permiten obtener una imagen nocturna en blanco y negro.",
    diagram: ["LED infrarrojo", "Escena", "Sensor"],
    tip: "Evita apuntar a paredes u objetos cercanos: el reflejo infrarrojo puede blanquear la imagen.",
  },
  {
    id: "wdr",
    acronym: "WDR",
    name: "Wide Dynamic Range",
    category: "Imagen",
    definition: "Equilibra zonas muy claras y muy oscuras dentro de una misma imagen.",
    example: "Ayuda a distinguir un rostro dentro de una entrada iluminada desde atrás.",
    diagram: ["Luz intensa", "WDR", "Imagen equilibrada"],
    tip: "Ajusta el nivel en el lugar y compara la imagen antes de dejar la instalación.",
  },
  {
    id: "ip-rating",
    acronym: "IP66",
    name: "Grado de protección de la carcasa",
    category: "Montaje",
    definition: "Indica protección contra el polvo y chorros potentes de agua, según las condiciones de ensayo.",
    example: "Una cámara IP66 está pensada para ubicaciones expuestas, si se instala correctamente.",
    diagram: ["Polvo", "Sellos", "Agua"],
    tip: "La clasificación no cubre conectores mal sellados ni una instalación distinta a la indicada por el fabricante.",
  },
  {
    id: "hdd",
    acronym: "HDD",
    name: "Unidad de disco duro",
    category: "Grabación",
    definition: "Almacena las grabaciones de video dentro del grabador.",
    example: "La capacidad disponible y la configuración de grabación determinan cuántos días se conservan los videos.",
    diagram: ["Cámara", "Grabador", "HDD"],
    tip: "Usa una unidad recomendada para videovigilancia y comprueba su estado desde el menú del grabador.",
  },
  {
    id: "ups",
    acronym: "UPS",
    name: "Sistema de alimentación ininterrumpida",
    category: "Energía",
    definition: "Mantiene equipos encendidos por un tiempo limitado cuando se corta la energía principal.",
    example: "Una UPS puede sostener el NVR, el switch y el módem durante un corte breve.",
    diagram: ["Red eléctrica", "UPS", "NVR + switch"],
    tip: "Calcula la carga total y prueba la autonomía real con los equipos conectados.",
  },
  {
    id: "utp",
    acronym: "UTP",
    name: "Cable de par trenzado sin blindaje",
    category: "Red",
    definition: "Cable de cobre usado para conectar dispositivos de red y transportar datos.",
    example: "Un tendido UTP conecta una cámara IP con el switch de la instalación.",
    diagram: ["Cámara", "UTP", "Switch"],
    tip: "Elige la categoría y longitud adecuadas; evita empalmes y separa el recorrido de fuentes de interferencia.",
  },
  {
    id: "rj45",
    acronym: "RJ45",
    name: "Conector de red de ocho contactos",
    category: "Montaje",
    definition: "Conector modular que termina cables Ethernet para unir equipos de red.",
    example: "Se crimpa al extremo del cable UTP y se conecta al puerto Ethernet de la cámara.",
    diagram: ["Cable UTP", "Conector", "Puerto Ethernet"],
    tip: "Respeta el mismo orden de colores en ambos extremos y verifica el cable con un probador.",
  },
  {
    id: "bitrate",
    acronym: "Bitrate",
    name: "Tasa de bits de video",
    category: "Grabación",
    definition: "Cantidad de datos que genera el video por segundo; influye en el detalle, la red y el espacio usado.",
    example: "Un bitrate más alto puede conservar más detalle, pero consume más almacenamiento y ancho de banda.",
    diagram: ["Resolución", "Bitrate", "Red + disco"],
    tip: "Equilibra calidad y días de grabación según el objetivo del cliente y la capacidad del sistema.",
  },
]

export const quickGuides: QuickGuide[] = [
  {
    id: "kit-check",
    title: "Revisa el kit antes de salir",
    category: "Preparación",
    duration: "3 min",
    summary: "Evita volver al almacén: verifica equipo, herramientas y condiciones del sitio.",
    materials: ["Orden de trabajo", "Kit asignado", "Herramientas"],
    steps: [
      { id: "order", title: "Confirma el sitio y el alcance", detail: "Revisa dirección, contacto, cantidad de equipos y lo acordado con el cliente." },
      { id: "equipment", title: "Cuenta equipos y accesorios", detail: "Compara modelos y cantidades con la orden; incluye fuentes, soportes y conectores." },
      { id: "tools", title: "Prepara herramientas y protección", detail: "Lleva probador de cable, herramienta de terminación, EPP y los elementos requeridos." },
      { id: "site", title: "Verifica condiciones de instalación", detail: "Confirma acceso, altura, recorrido de cable y disponibilidad de energía antes de perforar." },
    ],
    safetyNote: "No improvises herramientas de altura ni trabajes en un circuito energizado sin autorización y protección adecuada.",
  },
  {
    id: "ip-camera-install",
    title: "Instala una cámara IP",
    category: "Instalación",
    duration: "6 min",
    summary: "Prepara el punto, fija la cámara y deja protegido el cableado.",
    materials: ["Cámara y soporte", "Cable UTP", "Anclajes", "Probador de red"],
    steps: [
      { id: "view", title: "Valida el ángulo de visión", detail: "Comprueba cobertura, contraluz y privacidad antes de marcar el punto de montaje." },
      { id: "route", title: "Planifica el recorrido del cable", detail: "Protege el cable de bordes, calor, humedad y fuentes de interferencia." },
      { id: "mount", title: "Fija el soporte", detail: "Usa anclajes adecuados al material y verifica que el montaje no se mueva." },
      { id: "seal", title: "Conecta y sella la entrada", detail: "Termina el conector, confirma enlace de red y sella entradas expuestas según el fabricante." },
      { id: "aim", title: "Ajusta y prueba la imagen", detail: "Enfoca la escena de día y noche; revisa reflejos infrarrojos y zonas ciegas." },
    ],
    safetyNote: "Antes de perforar, identifica cables y tuberías ocultos. Asegura escaleras y usa protección para ojos y manos.",
  },
  {
    id: "recording-check",
    title: "Verifica la grabación antes de cerrar",
    category: "Puesta en marcha",
    duration: "4 min",
    summary: "Confirma canales, horario y reproducción para no entregar un sistema que solo muestra video en vivo.",
    materials: ["NVR o DVR", "Monitor", "Acceso a la cámara"],
    steps: [
      { id: "channels", title: "Comprueba todos los canales", detail: "Compara las cámaras instaladas con la vista en vivo y corrige nombres o posiciones." },
      { id: "clock", title: "Revisa fecha, hora y zona horaria", detail: "Ajusta la hora del grabador para que las búsquedas de incidentes sean confiables." },
      { id: "disk", title: "Confirma el estado del disco", detail: "Verifica que el HDD esté reconocido y sin alertas; revisa el modo de grabación." },
      { id: "playback", title: "Prueba reproducir una grabación", detail: "Busca un intervalo reciente y confirma imagen, hora y continuidad del video." },
      { id: "handover", title: "Explica la consulta al cliente", detail: "Muestra cómo encontrar una fecha y qué hacer si aparece una alerta del disco." },
    ],
  },
  {
    id: "no-video",
    title: "Resuelve una cámara sin imagen",
    category: "Diagnóstico",
    duration: "5 min",
    summary: "Aísla si la falla está en alimentación, cableado, red o configuración.",
    materials: ["Probador de red", "Cable de prueba", "Acceso al switch o grabador"],
    steps: [
      { id: "power", title: "Confirma la alimentación", detail: "Revisa PoE o fuente, indicadores del puerto y presupuesto disponible del switch." },
      { id: "cable", title: "Prueba el cable y los conectores", detail: "Inspecciona daños, orden de hilos y continuidad con un probador." },
      { id: "port", title: "Prueba otro puerto conocido", detail: "Usa un puerto funcional y etiqueta el original si sospechas una falla física." },
      { id: "network", title: "Comprueba la red y la dirección IP", detail: "Evita direcciones duplicadas y confirma que la cámara y el grabador estén en redes compatibles." },
      { id: "settings", title: "Verifica canal y credenciales", detail: "Revisa que el canal apunte al equipo correcto y que la contraseña no haya cambiado." },
    ],
  },
]

export const glossaryCategories = ["Todas", "Red", "Grabación", "Imagen", "Montaje", "Energía"] as const