/**
 * esta parte del desk es la uqe se tiene que conectar al wss porque
 * es la que está escuchando al backend -> creación de nuevos tickets
 */

const TICKETS_PENDING_ID = '#lbl-pending'
const DESK_HEADING_ID = '#desk-heading'
const ALERT_CLASS = '.alert'
const PROCEED_NEXT_TICKET = "#btn-draw"
const COMPLETE_TICKET = "#btn-done"
const LABEL_MESSAGES = '.messages'

const lblPending = document.querySelector( TICKETS_PENDING_ID )
const deskHeader = document.querySelector( DESK_HEADING_ID )
const noMoreAlet = document.querySelector( ALERT_CLASS )
const btnDraw = document.querySelector( PROCEED_NEXT_TICKET )
const btnDone = document.querySelector( COMPLETE_TICKET )
const lblCurrentTicket = document.querySelector( LABEL_MESSAGES )

let workingTicket = null;

// parámetros para encontrar el escritorio
const searchParams = new URLSearchParams( window.location.search )
if ( !searchParams.has( 'escritorio' ) ) {
  window.location = 'index.html'
  throw new Error( 'Desk is required' )
}
const deskNumber = searchParams.get( 'escritorio' )
deskHeader.innerHTML = deskNumber

async function loadInitialCount () {
  try {
    const ticketsPending = await fetch( '/api/ticket/pending' )
    const pendings = await ticketsPending.json()

    // lblPending.innerHTML = pendings.length || 0
    checkTicketCount( pendings.length )
  } catch ( error ) {
    console.error( 'pending tickets not found', error )
  }

}

async function checkTicketCount ( currentCount = 0 ) {

  if ( currentCount === 0 ) {

    noMoreAlet.classList.remove( 'd-none' )
    lblPending.classList.add( 'd-none' )
  } else {
    noMoreAlet.classList.add( 'd-none' )
    lblPending.classList.remove( 'd-none' )

  }


  lblPending.innerHTML = currentCount;
}

/**
 * es recomendable no hacer las funciones dentro de los listeners
 * sino abtraerlas para poder reutilizarlas y llamarlas una vez
 * creadas en el listener de cualquier elemento
 */

async function getTicket ( desk ) {
  const tickets = await fetch( `/api/ticket/draw/${ desk }` )
  console.log( { tickets } );

  const ticket = await tickets.json()
  console.log( 'ticket', ticket );

  if ( ticket.ok === 'fasle' ) {
    lblCurrentTicket.innerHTML = 'there are not tickets'
    return
  }

  workingTicket = ticket;
  lblCurrentTicket.innerHTML = ticket.number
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

    // lblPending.innerHTML = payload
    checkTicketCount( payload )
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

// listeners
btnDraw.addEventListener( 'click', () => {
  // addEventListener necesita una referencia a una función para guardarla y llamarla luego, 
  // en cada click. Escribiendo getTicket(deskNumber) la ejecutas ya, ahí mismo, y le pasas lo que devuelve
  getTicket( deskNumber );
  // checkTicketCount()
} )

// init
connectToWSs();
loadInitialCount()