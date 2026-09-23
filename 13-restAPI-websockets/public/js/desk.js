/**
 * esta parte del desk es la uqe se tiene que conectar al wss porque
 * es la que está escuchando al backend -> creación de nuevos tickets
 */

const TICKETS_PENDING_ID = '#lbl-pending'

const lblPending = document.querySelector( TICKETS_PENDING_ID )

async function loadInitialCount () {
  try {
    const ticketsPending = await fetch( '/api/ticket/pending' )
    const pendings = await ticketsPending.json()

    lblPending.innerHTML = pendings.length || 0
  } catch ( error ) {
    console.error( 'pending tickets not found', error )
  }

}

function connectToWSs () {
  const socket = new WebSocket( 'ws://localhost:3000/ws' )

  socket.onmessage = ( event ) => {
    // el evento que quieres escuchar y mandar como mensaje es el de 'on-ticket-count-changed'
    console.log( event.data ); //string
    // console.log( JSON.parse( event.data )  ); // JSON
    // console.log( JSON.parse( event.data ).payload ); // number

    // necesito el pase porque estoy haciendo en el wss.service.ts un stringify 
    // porque solo se pueden pasar string
    const { type, payload } = JSON.parse( event.data )

    // este es el tipo de dato que quiero y que le he puesto
    if ( type !== 'on-ticket-count-changed' ) return;

    lblPending.innerHTML = payload
  }

  socket.onclose = ( event ) => {
    console.log( 'ws connection close' );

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
connectToWSs();
loadInitialCount()