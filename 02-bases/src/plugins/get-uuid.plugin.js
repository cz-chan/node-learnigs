// import { v4 as uuidv4 } from 'uuid'; como uso commonJS por ahora, la vieja forma, esta forma no funciona ya que es del Node moderno.
const { v4: uuidv4 } = require( 'uuid' ); // esta es la import del commonJS y no la del type: module

const getUUID = () => {
  return uuidv4()
}

module.exports = {
  getUUID
}