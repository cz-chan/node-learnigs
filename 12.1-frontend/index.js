// ojo. el navegador no puede importar un .ts nativo. o crear un entorno vit o pasar .js puro

const FORM_LABEL = "form";
const INPUT_LABEL = "input";
const MESSAGE_ELEMENTS_SEED = "#message";
const STATUS = '.status'

const form = document.querySelector( FORM_LABEL );
const input = document.querySelector( INPUT_LABEL );
const messagesElement = document.querySelector( MESSAGE_ELEMENTS_SEED );
const statusElement = document.querySelector( STATUS );

if ( !form ) throw new Error( "form does not exist" );
if ( !input ) throw new Error( "input does not exist" );
if ( !messagesElement ) throw new Error( "messages seed does not exist" );

let socket = null;

function sendmessage ( message ) {
	socket && socket.send( message ); // así se envia algo desde el cliente .send()
	// socket?.send( message ); // es igual que el de arriba
}

// ver mensajes
function renderMessage ( message ) {
	const li = document.createElement( "li" );
	li.innerHTML = message;
	messagesElement?.prepend( li ); // prepend y no apend para que salga el primero y no el último
}

form.addEventListener( "submit", ( event ) => {
	event.preventDefault();

	const mssg = input.value;
	sendmessage( mssg );
	input.value = null; // limpiar el input
} );

// función para que se conecte de manera automática porque esta libreria de ws no la tiene pero otras sí
function connectToServer () {
	socket = new WebSocket( "ws://localhost:3000" );

	socket.onopen = ( event ) => {
		// console.log(event);

		console.log( "connected!" );
		statusElement.innerText = 'online'
		statusElement.style.color = 'green'


	};

	socket.onclose = ( event ) => {
		console.log( event );

		console.log( "disconnected!" );
		statusElement.innerText = 'offline'
		statusElement.style.color = 'red'

		setTimeout( () => {
			renderMessage( payload.payload )
		}, 1500 )
		/*
		este tiempo debe ser multiplicado por un número aleatorio en cada usuario 
		para que no se envie la petición de manera simultánea en todos los usuarios 
		a la vez para que no haya un overbooking
		*/
	};

	socket.onmessage = ( event ) => {
		// la data viene en el event.data
		// console.log(event.data);

		const payload = JSON.parse( event.data );
		// console.log(payload);
		renderMessage( payload.payload );
	};

}

connectToServer();


// console.log("hello mthrfkr");

// const socket = new WebSocket( "ws://localhost:3000" );

// function sendmessage ( message ) {
// 	socket.send( message ); // así se envia algo desde el cliente .send()
// }

// form.addEventListener( "submit", ( event ) => {
// 	event.preventDefault();

// 	const mssg = input.value;
// 	sendmessage( mssg );
// 	input.value = ""; // limpiar el input
// } );

// // ver mensajes
// function renderMessage ( message ) {
// 	const li = document.createElement( "li" );
// 	li.innerHTML = message;
// 	messagesElement?.prepend( li ); // prepend y no apend para que salga el primero y no el último
// }

// socket.onopen = ( event ) => {
// 	// console.log(event);

// 	console.log( "connected!" );
// };

// socket.onclose = ( event ) => {
// 	console.log( event );

// 	console.log( "disconnected!" );
// };

// socket.onmessage = ( event ) => {
// 	// la data viene en el event.data
// 	// console.log(event.data);

// 	const payload = JSON.parse( event.data );
// 	// console.log(payload);
// 	renderMessage( payload.payload );
// };
