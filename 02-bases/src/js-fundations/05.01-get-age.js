const getAge = ( birthdate ) => {
  const [ year, month, day ] = birthdate.split( '-' ).map( Number )
  const today = new Date()

  let age = today.getFullYear() - year

  // ¿ya pasó el cumpleaños este año?
  const cumpleYaPaso =
    today.getMonth() + 1 > month ||
    ( today.getMonth() + 1 === month && today.getDate() >= day )

  if ( !cumpleYaPaso ) age--

  return age
}

module.exports = {
  getAge
}