
function renderTickets ( tickets = [] ) {
  for ( let i = 0; i < tickets.length; i++ ) {

    if ( i >= 4 ) break; // proque solo quieres los 4 primeros
    const ticket = tickets[ i ]

    if ( !ticket ) continue; // si no hay ticket pasa de iteración

    const lblTicket = document.querySelector( `#lbl-ticket-0${ i + 1 }` )
    const lblDesk = document.querySelector( `#lbl-desk-0${ i + 1 }` )


    lblTicket.innerHTML = `Atendiendo al ticket ${ ticket.number }`
    lblDesk.innerHTML = `En el ${ ticket.handleAtDesk }`
  }
}

async function getWorkingTickets () {

  try {

    const tickets = await fetch( '/api/ticket/in-progress/' )
    const ticket = await tickets.json()

    // console.log( 'tickets', ticket );
    renderTickets( ticket )

  } catch ( error ) {
    console.error( 'error in working tickets', error )
  }

}


// conexion con ws
function connectToWSs () {
  // creas la conexión
  const socket = new WebSocket( 'ws://localhost:3000/ws' )

  socket.onmessage = ( event ) => {
    // console.log( 'evento ws', event.data ); // viene en formato string -> JSON.parse

    // aquí podemos hacer un switch si estás escuchando distintos ws
    const { type, payload } = JSON.parse( event.data )
    if ( type !== 'on-wip-changed' ) return // solo quieres escuchar ese evento aquí

    renderTickets( payload )

  }

  socket.onclose = ( event ) => {

    setTimeout( () => {
      console.log( 'retrying to connect to ws' );

      connectToWSs();
    }, 2000 )
  }

  socket.onopen = ( event ) => {
    console.log( 'ws connected' );

  }
}


// init
getWorkingTickets()
connectToWSs()