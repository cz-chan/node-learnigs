const fs = require( 'fs' )

const data = fs.readFileSync( 'README.md', 'utf8' )

const newContent = data.replace( /React/ig, 'Angular' ) // sustituye todo los react sea mayus o no por Angualar

// console.log( data );
/**
 * para que esto funcione, la ejecución de node debe estar dentro de la misma carpeta y no fuera aunque 
 * hagas referencia a dicho folder y archivo
 * 
 * ~/01-fundamentos node app.js -> funciona
 * ~/node-course node 01-fundamentos/app.js -> NO funciona
 */


// al ejecutar este archivho app.js, este fs me crea una copia del README pero con los relaces qeu le he pedido
fs.writeFileSync( 'NEW-README.md', newContent )

// tarea: encontrar la cantidad de reacts que aparecen en el texto
let reacts = 0
const reactWordCount = data.split( " " ).forEach( ( value ) => {
  if ( value.toLowerCase().includes( "react" ) ) {
    reacts++
  }
} )
console.log( reacts );


/**
 * solución de fernando
 */
const reactCounter = data.split( " " ).filter( words => words.toLowerCase().includes( 'react' ) ).length // mal
console.log( reactCounter );

// o 
const optWay = data.match( /react/ig ?? [] ).length
console.log( optWay );
