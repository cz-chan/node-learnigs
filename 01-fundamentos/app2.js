console.log( 'Inicio de programa' ); // 1

setTimeout( () => {
  console.log( 'Primer Timeout' ); // 5
}, 3000 );


setTimeout( () => {
  console.log( 'Segundo Timeout' ); // 3
}, 0 );


setTimeout( () => {
  console.log( 'Tercer Timeout' ); // 4
}, 0 );


console.log( 'Fin de programa' ); // 2

console.log( 'A' ); // 1

setTimeout( () => {
  console.log( 'A Timeout' ); // 5
}, 3000 );


setTimeout( () => {
  console.log( 'B Timeout' ); // 3 ->  
  /*Node (y el navegador) hace clamp del delay a un mínimo de 1 ms: setTimeout(fn, 0) se convierte internamente en 1. Por eso 0 y 1 acaban con el mismo delay, y el desempate es orden de registro (FIFO) en la fase timers del event loop. B Timeout se registró antes que C Timeout, así que sale antes.*/
}, 1 );


setTimeout( () => {
  console.log( 'C Timeout' ); // 4
}, 0 );


console.log( 'B' ); // 2