// no puedo usar las funciones si no se exportan -> pero no se puede con un export const ...

// export const emailTemplate = `
//   <div>
//     <h1>Hi, {{name}}</h1>
//     <p>Thank you for your email!</p>
//   </div>
// `;
const emailTemplate = `
  <div>
    <h1>Hi, {{name}}</h1>
    <p>Thank you for your email!</p>
  </div>
`;

// la buena práctica dice que lo exportemos como un objeto por si el día 
// de mañana vas a exportar más cosas
module.exports = {
  emailTemplate
}