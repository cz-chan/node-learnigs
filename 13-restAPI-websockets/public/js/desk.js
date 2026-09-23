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
const READY_TO_WORK = '.ready'
const BUSY = '.busy'

const lblPending = document.querySelector( TICKETS_PENDING_ID )
const deskHeader = document.querySelector( DESK_HEADING_ID )
const noMoreAlet = document.querySelector( ALERT_CLASS )
const btnDraw = document.querySelector( PROCEED_NEXT_TICKET )
const btnDone = document.querySelector( COMPLETE_TICKET )
const lblCurrentTicket = document.querySelector( LABEL_MESSAGES )
const readyToWorkLabel = document.querySelector( READY_TO_WORK )
const busyToWorkLabel = document.querySelector( BUSY )

let workingTicket = null;
let pendingCount = 0;

function render () {
  // botones
  btnDraw.disabled = pendingCount === 0
  btnDone.disabled = workingTicket === null

  // cola
  lblPending.innerHTML = pendingCount
  noMoreAlet.classList.toggle( 'd-none', pendingCount !== 0 )
  lblPending.classList.toggle( 'd-none', pendingCount === 0 )

  // cabecera "atendiendo / no disponible"
  readyToWorkLabel.classList.toggle( 'd-none', workingTicket === null )
  busyToWorkLabel.classList.toggle( 'd-none', workingTicket !== null )
  lblCurrentTicket.innerHTML = workingTicket ? workingTicket.number : '....'
}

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
function checkTicketCount ( currentCount = 0 ) {
  pendingCount = currentCount
  render()
}

/**
 * es recomendable no hacer las funciones dentro de los listeners
 * sino abtraerlas para poder reutilizarlas y llamarlas una vez
 * creadas en el listener de cualquier elemento
 */

async function getTicket ( desk ) {
  try {
    // esto mata los tickets en el background. hace que pasen de done false a true
    // si silo tienes una mesa, cuando coges al siguiente, ya has acabado con el que tenías
    await finishedTicket()

    const resp = await fetch( `/api/ticket/draw/${ desk }` )

    if ( !resp.ok ) {
      workingTicket = null
      render()
      return
    }

    workingTicket = await resp.json()
    render()

  } catch ( error ) {
    console.error( 'error to getting tickets', error );

  }
}

async function finishedTicket () {
  if ( !workingTicket ) return; // si no hay un ticket en le que trabajar, no hay que hacer nada

  try {
    // es una petición PUT por lo qeu hay que pasarle el method
    const data = await fetch( `/api/ticket/done/${ workingTicket.id }`, {
      method: 'PUT'
    } )

    const { ticket, status, message } = await data.json()
    // console.log( ticket, status, message );



    if ( status === 'ok' ) {
      workingTicket = null
      render()
    }


    console.log( 'click' );

  } catch ( error ) {
    console.error( 'error closing ticket', error )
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
btnDone.addEventListener( 'click', finishedTicket )

// init
connectToWSs();
loadInitialCount()