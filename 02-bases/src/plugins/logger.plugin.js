const winston = require( "winston" )
const { combine, timestamp, json } = winston.format // uso de las fechas para winston que trae nativo
// el combine es para combinar todo, el timestamp para la fecha y el json para que me devuelva la data
// en formato json

const logger = winston.createLogger( {
  level: 'info',
  format: combine(
    timestamp(),
    json()
  ),
  // format: winston.format.json(), // lo que viene por defecto que es un json pero si queires 
  // recibir algo más de info, usa el combine para moldearlo a tu manera
  // defaultMeta: { service: 'user-service' },
  transports: [
    //
    // - Write all logs with importance level of `error` or higher to `error.log`
    //   (i.e., error, fatal, but not other levels)
    //
    new winston.transports.File( { filename: 'error.log', level: 'error' } ),
    //
    // - Write all logs with importance level of `info` or higher to `combined.log`
    //   (i.e., fatal, error, warn, and info, but not trace)
    //
    new winston.transports.File( { filename: 'combined.log' } ),
  ],

}
);

// if ( process.env.NODE_ENV !== 'production' ) {
//   logger.add( new winston.transports.Console( {
//     format: winston.format.simple(),
//   } ) );
// }

module.exports = {
  // exporto por defecto una factory function que me sirve tanto para detectar el servicio como para 
  // crear los logs (estos últimos son los que me crea el winston pero el servicio es lo que quiero 
  // recibir y lo que yo creo como factory function que me sirve como un extra )
  buildLogger ( service ) {
    return {
      // es buena práctica y útil tener una forma de saber CUÁNDO sucedieron las cosas, una fecha
      log: ( message ) => {
        // creación de logs. esto lo recibe todo, los errores y los logs
        logger.log( "info", { message, service } );
      },
      error: ( message ) => {
        // creación de erroes. esto es lo que se envia al error.log
        logger.error( "error:", {
          message,
          service,
          // at: new Date().toISOString() // esta es forma manual pero winston ya trae una por defecto
        } )
      }
    }

  },
  logger
}