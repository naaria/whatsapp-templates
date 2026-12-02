// Modelo: qué es una plantilla
export class Template {
  constructor(titulo, mensaje, hashtag, atajo = "") {
    this.id = crypto.randomUUID();   // ← id único garantizado (un texto)
    this.titulo = titulo;
    this.mensaje = mensaje;
    this.hashtag = hashtag;
    this.atajo = atajo;              // respuesta rápida opcional, ej. "/workshop" (se usa al importar)
    this.fecha = new Date();         // ← guarda el momento exacto de creación
  }
}
