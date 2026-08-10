// console.log( process.env );

const { SHELL } = process.env

// console.log( SHELL );

const characters = [ 'FLASH', 'BATMAN', 'SUPERMAN' ]
const [ , , superman ] = characters
// console.log( superman );

module.exports = {
  characters,
  superman
}