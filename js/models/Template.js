// Modelo: qué es una plantilla
class Template {
  constructor(titulo, mensaje, hashtag) {
    this.titulo = titulo;
    this.mensaje = mensaje;
    this.hashtag = hashtag;
    this.fecha = new Date();   // ← guarda el momento exacto de creación
  }
}
