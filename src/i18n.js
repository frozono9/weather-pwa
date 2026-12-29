const T = {
  en: {
    lang: 'English', weather: 'Weather', search: 'Search for a city or airport', now: 'Now', auto: 'Auto',
    days: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
    cities: { barcelona: ['Barcelona', 'Spain'], seoul: ['Seoul', 'Korea'], zurich: ['Zurich', 'Switzerland'], paris: ['Paris', 'France'], newyork: ['New York', 'United States'], amsterdam: ['Amsterdam', 'Netherlands'], london: ['London', 'England'], sanfrancisco: ['San Francisco', 'United States'] },
    sky: { sunny: ['Sunny', 'Clear'], mostlySunny: ['Mostly Sunny', 'Mostly Clear'], partlyCloudy: ['Partly Cloudy', 'Partly Cloudy'], mostlyCloudy: ['Mostly Cloudy', 'Mostly Cloudy'], cloudy: ['Cloudy', 'Cloudy'], rain: ['Rain', 'Rain'], snow: ['Snow', 'Snow'], fog: ['Fog', 'Fog'] },
    kinds: { sun: 'Sunny', moon: 'Clear', cloud: 'Cloudy', rain: 'Rainy', storm: 'Stormy', snow: 'Snowy' },
    stays: k => `${k} conditions will continue for the rest of the day.`, turns: (k, h) => `${k} conditions expected around ${h}.`,
    hi: 'H', lo: 'L', forecast: '10-day forecast', air: 'Air quality', airLevels: ['Good', 'Moderate', 'Poor'],
    airText: n => `Air quality is ${n}, which is the same as yesterday at about this time.`, more: 'See More', temperature: 'Temperature',
    uv: 'UV index', uvLevels: ['Low', 'Moderate', 'High'], uvText: 'Low for the rest of the day.', uvDay: 'Use sun protection until 4PM.', sunrise: 'Sunrise', sunset: 'Sunset',
    wind: 'Wind', compass: ['N', 'E', 'S', 'W'], rainfall: 'Rainfall', last24: 'in last 24h', next24: n => `${n} mm expected in next 24h.`,
    feels: 'Feels like', feelsText: 'Similar to the actual temperature.', humidity: 'Humidity', dew: n => `The dew point is ${n}° right now.`,
    about: 'Learn more about weather data and map data', maps: 'Map data © OpenStreetMap contributors',
    settings: 'Settings', back: 'Back', language: 'Language', today: 'Current Day of the Week', values: 'Force Values', min: 'Minimum Temperature', max: 'Maximum Temperature', icon: 'Force Icon', lock: 'Lock City After', seconds: n => `${n} s`, reset: 'Reset',
    icons: { sun: 'Sunny', cs: 'Cloudy Sun', cloud: 'Cloudy', snow: 'Snow', lr: 'Light Rain', hr: 'Heavy Rain', th: 'Thunderstorm', scr: 'Sunny Cloudy Rainy', cm: 'Cloudy Moon' },
    live: 'Live Weather', updated: 'Updated', suggested: 'Suggested Values', range: 'This week the cities show lows from {a}° to {b}° and highs from {c}° to {d}°.', source: 'Weather data by Open-Meteo.com',
    photosReveal: 'Photos Reveal', homeShot: 'Home Screen Screenshot', spots: 'Mark Weather and Photos Icons', tapWeather: 'Tap the Weather icon', tapPhotos: 'Now tap the Photos icon', filler: 'Other Photos', postcards: 'Postcards', add: 'Add', clear: 'Remove All', set: 'Set', addMore: 'Add More', remove: 'Remove', replace: 'Replace',
    photosNote: 'Opens on your home screen. In Weather, tap the map button or swipe up on the toolbar to go back to it. The last photo is the postcard for the locked city.',
    recents: 'Recents', albums: 'Albums', select: 'Select', yesterday: 'Yesterday', edit: 'Edit', count: '7,118 Photos, 650 Videos', tabs: ['Library', 'For You', 'Albums', 'Search'],
  },
  es: {
    lang: 'Español', weather: 'Tiempo', search: 'Buscar una ciudad o aeropuerto', now: 'Ahora', auto: 'Auto',
    days: ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'],
    cities: { barcelona: ['Barcelona', 'España'], seoul: ['Seúl', 'Corea'], zurich: ['Zúrich', 'Suiza'], paris: ['París', 'Francia'], newyork: ['Nueva York', 'Estados Unidos'], amsterdam: ['Ámsterdam', 'Países Bajos'], london: ['Londres', 'Inglaterra'], sanfrancisco: ['San Francisco', 'Estados Unidos'] },
    sky: { sunny: ['Soleado', 'Despejado'], mostlySunny: ['Mayormente soleado', 'Mayormente despejado'], partlyCloudy: ['Parcialmente nublado', 'Parcialmente nublado'], mostlyCloudy: ['Mayormente nublado', 'Mayormente nublado'], cloudy: ['Nublado', 'Nublado'], rain: ['Lluvia', 'Lluvia'], snow: ['Nieve', 'Nieve'], fog: ['Niebla', 'Niebla'] },
    kinds: { sun: 'soleado', moon: 'despejado', cloud: 'nublado', rain: 'lluvioso', storm: 'tormentoso', snow: 'con nieve' },
    stays: k => `El tiempo seguirá ${k} durante el resto del día.`, turns: (k, h) => `Se espera tiempo ${k} hacia las ${h}.`,
    hi: 'Máx.', lo: 'Mín.', forecast: 'Previsión de 10 días', air: 'Calidad del aire', airLevels: ['Buena', 'Moderada', 'Mala'],
    airText: n => `La calidad del aire es ${n}, igual que ayer a esta hora.`, more: 'Ver más', temperature: 'Temperatura',
    uv: 'Índice UV', uvLevels: ['Bajo', 'Moderado', 'Alto'], uvText: 'Bajo durante el resto del día.', uvDay: 'Usa protección solar hasta las 16.', sunrise: 'Amanecer', sunset: 'Atardecer',
    wind: 'Viento', compass: ['N', 'E', 'S', 'O'], rainfall: 'Precipitación', last24: 'en las últimas 24 h', next24: n => `${n} mm previstos en las próximas 24 h.`,
    feels: 'Sensación', feelsText: 'Similar a la temperatura real.', humidity: 'Humedad', dew: n => `El punto de rocío es de ${n}° ahora.`,
    about: 'Más información sobre los datos meteorológicos y de mapas', maps: 'Datos de mapas © colaboradores de OpenStreetMap',
    settings: 'Ajustes', back: 'Atrás', language: 'Idioma', today: 'Día actual de la semana', values: 'Valores forzados', min: 'Temperatura mínima', max: 'Temperatura máxima', icon: 'Icono forzado', lock: 'Fijar ciudad tras', seconds: n => `${n} s`, reset: 'Restablecer',
    icons: { sun: 'Soleado', cs: 'Sol y nubes', cloud: 'Nublado', snow: 'Nieve', lr: 'Lluvia ligera', hr: 'Lluvia intensa', th: 'Tormenta', scr: 'Sol, nubes y lluvia', cm: 'Luna y nubes' },
    live: 'Tiempo real', updated: 'Actualizado', suggested: 'Valores sugeridos', range: 'Esta semana las ciudades muestran mínimas de {a}° a {b}° y máximas de {c}° a {d}°.', source: 'Datos meteorológicos de Open-Meteo.com',
    photosReveal: 'Revelación en Fotos', homeShot: 'Captura de la pantalla de inicio', spots: 'Marcar iconos de Tiempo y Fotos', tapWeather: 'Toca el icono de Tiempo', tapPhotos: 'Ahora toca el icono de Fotos', filler: 'Otras fotos', postcards: 'Postales', add: 'Añadir', clear: 'Eliminar todas', set: 'Listo', addMore: 'Añadir más', remove: 'Eliminar', replace: 'Cambiar',
    photosNote: 'Se abre en tu pantalla de inicio. En Tiempo, toca el botón del mapa o desliza hacia arriba en la barra para volver a ella. La última foto es la postal de la ciudad fijada.',
    recents: 'Recientes', albums: 'Álbumes', select: 'Seleccionar', yesterday: 'Ayer', edit: 'Editar', count: '7.118 fotos, 650 vídeos', tabs: ['Fototeca', 'Para ti', 'Álbumes', 'Buscar'],
  },
  ca: {
    lang: 'Català', weather: 'Temps', search: 'Cerca una ciutat o un aeroport', now: 'Ara', auto: 'Auto',
    days: ['Dg.', 'Dl.', 'Dt.', 'Dc.', 'Dj.', 'Dv.', 'Ds.'],
    cities: { barcelona: ['Barcelona', 'Espanya'], seoul: ['Seül', 'Corea'], zurich: ['Zúric', 'Suïssa'], paris: ['París', 'França'], newyork: ['Nova York', 'Estats Units'], amsterdam: ['Amsterdam', 'Països Baixos'], london: ['Londres', 'Anglaterra'], sanfrancisco: ['San Francisco', 'Estats Units'] },
    sky: { sunny: ['Assolellat', 'Serè'], mostlySunny: ['Majorment assolellat', 'Majorment serè'], partlyCloudy: ['Parcialment ennuvolat', 'Parcialment ennuvolat'], mostlyCloudy: ['Majorment ennuvolat', 'Majorment ennuvolat'], cloudy: ['Ennuvolat', 'Ennuvolat'], rain: ['Pluja', 'Pluja'], snow: ['Neu', 'Neu'], fog: ['Boira', 'Boira'] },
    kinds: { sun: 'assolellat', moon: 'serè', cloud: 'ennuvolat', rain: 'plujós', storm: 'tempestuós', snow: 'amb neu' },
    stays: k => `El temps continuarà ${k} la resta del dia.`, turns: (k, h) => `S’espera temps ${k} cap a les ${h}.`,
    hi: 'Màx.', lo: 'Mín.', forecast: 'Previsió de 10 dies', air: 'Qualitat de l’aire', airLevels: ['Bona', 'Moderada', 'Dolenta'],
    airText: n => `La qualitat de l’aire és ${n}, igual que ahir a aquesta hora.`, more: 'Mostra’n més', temperature: 'Temperatura',
    uv: 'Índex UV', uvLevels: ['Baix', 'Moderat', 'Alt'], uvText: 'Baix durant la resta del dia.', uvDay: 'Fes servir protecció solar fins a les 16.', sunrise: 'Sortida del sol', sunset: 'Posta',
    wind: 'Vent', compass: ['N', 'E', 'S', 'O'], rainfall: 'Precipitació', last24: 'en les últimes 24 h', next24: n => `${n} mm previstos en les pròximes 24 h.`,
    feels: 'Sensació', feelsText: 'Similar a la temperatura real.', humidity: 'Humitat', dew: n => `El punt de rosada és de ${n}° ara.`,
    about: 'Més informació sobre les dades meteorològiques i de mapes', maps: 'Dades de mapes © col·laboradors d’OpenStreetMap',
    settings: 'Configuració', back: 'Enrere', language: 'Idioma', today: 'Dia actual de la setmana', values: 'Valors forçats', min: 'Temperatura mínima', max: 'Temperatura màxima', icon: 'Icona forçada', lock: 'Fixa la ciutat després de', seconds: n => `${n} s`, reset: 'Restableix',
    icons: { sun: 'Assolellat', cs: 'Sol i núvols', cloud: 'Ennuvolat', snow: 'Neu', lr: 'Pluja lleugera', hr: 'Pluja intensa', th: 'Tempesta', scr: 'Sol, núvols i pluja', cm: 'Lluna i núvols' },
    live: 'Temps real', updated: 'Actualitzat', suggested: 'Valors suggerits', range: 'Aquesta setmana les ciutats mostren mínimes de {a}° a {b}° i màximes de {c}° a {d}°.', source: 'Dades meteorològiques d’Open-Meteo.com',
    photosReveal: 'Revelació a Fotos', homeShot: 'Captura de la pantalla d’inici', spots: 'Marca les icones de Temps i Fotos', tapWeather: 'Toca la icona de Temps', tapPhotos: 'Ara toca la icona de Fotos', filler: 'Altres fotos', postcards: 'Postals', add: 'Afegeix', clear: 'Elimina-les totes', set: 'Fet', addMore: 'Afegeix-ne més', remove: 'Elimina', replace: 'Canvia',
    photosNote: 'S’obre a la teva pantalla d’inici. A Temps, toca el botó del mapa o llisca cap amunt a la barra per tornar-hi. L’última foto és la postal de la ciutat fixada.',
    recents: 'Recents', albums: 'Àlbums', select: 'Selecciona', yesterday: 'Ahir', edit: 'Edita', count: '7.118 fotos, 650 vídeos', tabs: ['Fototeca', 'Per a tu', 'Àlbums', 'Cerca'],
  },
};
export const LANGS = Object.keys(T);
export const dict = lang => T[lang] || T.en;
/** "10PM" with small AM/PM in English, "22" elsewhere. Minutes are optional. */
export function clock(lang, minutes, withMinutes = false, html = true) {
  const m = ((Math.round(minutes) % 1440) + 1440) % 1440, h = Math.floor(m / 60), mm = String(m % 60).padStart(2, '0');
  if (lang !== 'en') return withMinutes ? `${h}:${mm}` : String(h).padStart(2, '0');
  const half = h < 12 ? 'AM' : 'PM', body = `${h % 12 || 12}${withMinutes ? `:${mm}` : ''}`;
  return body + (html ? `<small>${half}</small>` : half);
}
