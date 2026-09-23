
const ID_TICKET_COUNT_ELEMENT = '#lbl-new-ticket'
const ID_CREATE_NEW_TICKET_BTN = '#generate-new-ticket'
const LAST_TICKET_URL = '/api/ticket/last'
const TICKET_URL = '/api/ticket/'
// const LAST_TICKET_URL = 'http://localhost:3000/api/ticket/last' // no hace falta el http...

const count_ticket_element = document.querySelector( ID_TICKET_COUNT_ELEMENT )
const new_ticket_btn = document.querySelector( ID_CREATE_NEW_TICKET_BTN )

async function getTicketCount () {

  try {
    const tickets = await fetch( LAST_TICKET_URL )
    // console.log( 'tickets', tickets );

    const number = await tickets.json()
    // console.log( 'number', number );

    console.log( 'ticket was found' );

    count_ticket_element.innerHTML = number
    return number

  } catch ( error ) {
    console.error( { error } )
    console.log( 'the tickets not found' );

  }

}
getTicketCount()

async function createNewTicket ( lastTicket ) {

  try {
    const createTicket = await fetch( TICKET_URL, {
      method: 'POST' // tiene post que lo quieres crear, no estás haciendo un GET
    } )
    const newTicket = await createTicket.json()

    count_ticket_element.innerHTML = newTicket.number;
    /**
     * Así viene el ticke, y como necesito solo en number, cojo se .number
     * 
       "id": "0eeae2b1-b2b5-40d6-b3f2-51c31f2aaae5",
        "number": 7,
        "createdAt": "2026-09-23T06:28:05.212Z",
        "done": false
     */
  } catch ( error ) {

  }

}

new_ticket_btn.addEventListener( 'click', createNewTicket )