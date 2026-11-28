/* Funciones compartidas por todas las páginas */
const API = {
    get(url, datos) {
        return $.ajax({ url: 'api/' + url, method: 'GET', data: datos, dataType: 'json' });
    },
    enviar(metodo, url, cuerpo) {
        return $.ajax({
            url: 'api/' + url,
            method: metodo,
            data: JSON.stringify(cuerpo || {}),
            contentType: 'application/json; charset=utf-8',
            dataType: 'json'
        });
    },
    post(url, cuerpo) { return this.enviar('POST', url, cuerpo); },
    put(url, cuerpo) { return this.enviar('PUT', url, cuerpo); },
    del(url) { return this.enviar('DELETE', url); }
};

function mensajeError(xhr) {
    if (xhr && xhr.responseJSON && xhr.responseJSON.error) return xhr.responseJSON.error;
    if (xhr && xhr.status === 0) return 'No se pudo conectar con el servidor.';
    return 'Ocurrió un error inesperado (' + (xhr ? xhr.status : '?') + ').';
}

function esc(texto) {
    return $('<div>').text(texto == null ? '' : String(texto)).html();
}

function aviso(mensaje, tipo) {
    $('.toast').remove();
    const $t = $('<div class="toast">').toggleClass('error', tipo === 'error').text(mensaje).appendTo('body');
    setTimeout(() => $t.fadeOut(300, () => $t.remove()), 3200);
}

function avisoError(xhr) { aviso(mensajeError(xhr), 'error'); }
