const users = [
  { id: 1, name: "John Doe" },
  { id: 2, name: "Jane Doe" }
]

const getUserByID = ( users, id, callback ) => {
  const user = users.find( user => user.id === id )
  // console.log( { user } );

  // si no se encuentra el usar o hay algún error, se ejecuta el callback
  if ( !user ) callback( `user not found with id ${ id }` )

  return callback( null, user )

}

// getUserByID( users, 2 )

module.exports = {
  getUserByID,
  users
}