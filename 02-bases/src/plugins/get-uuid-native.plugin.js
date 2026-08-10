const { randomUUID } = require( 'node:crypto' );

const getUUID = () => randomUUID();

module.exports = { getUUID };