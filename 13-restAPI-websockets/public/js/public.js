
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

    console.log( 'tickets', ticket );
    renderTickets( ticket )

  } catch ( error ) {
    console.error( 'error in working tickets', error )
  }

}



// init
getWorkingTickets()