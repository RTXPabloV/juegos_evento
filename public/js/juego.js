$(function () {
    const CLAVE_ESTADO = 'juego_preguntas_partida';

    let config = null;
    let categorias = [];
    let estado = cargarEstado();      // { usadas: [ids de preguntas], cartas: ["catId-n"] }
    let temporizador = null;
    let preguntaActual = null;
    let $cartaActual = null;
    let cargando = false;

    // ---------- Estado de la partida (sobrevive a un F5) ----------
    function cargarEstado() {
        try {
            const e = JSON.parse(sessionStorage.getItem(CLAVE_ESTADO));
            if (e && Array.isArray(e.usadas) && Array.isArray(e.cartas)) return e;
        } catch (err) { /* sin storage disponible */ }
        return { usadas: [], cartas: [] };
    }
    function guardarEstado() {
        try { sessionStorage.setItem(CLAVE_ESTADO, JSON.stringify(estado)); } catch (err) { /* ignorar */ }
    }

    // ---------- Carga inicial ----------
    $.when(API.get('config'), API.get('categorias', { activas: 1 }))
        .done(function (rConfig, rCategorias) {
            config = rConfig[0];
            categorias = rCategorias[0];
            $('#titulo-juego').text(config.titulo);
            document.title = config.titulo;
            dibujarTablero();
        })
        .fail(function (xhr) {
            $('#tablero').html('<div class="tablero-vacio">⚠ ' + esc(mensajeError(xhr)) + '</div>');
        });

    // ---------- Tablero ----------
    function dibujarTablero() {
        const $tablero = $('#tablero').empty();

        if (!categorias.length) {
            $tablero.html('<div class="tablero-vacio">No hay categorías activas. ' +
                '<a href="configuracion.html">Crea o activa alguna aquí</a>.</div>');
            actualizarProgreso();
            return;
        }

        $tablero.css('--columnas', categorias.length);
        const $cabecera = $('<div class="tablero-cabecera">');
        const $cuerpo = $('<div class="tablero-cuerpo">');

        categorias.forEach(function (cat) {
            $cabecera.append($('<div class="cat-titulo">').text(cat.nombre));

            const $columna = $('<div class="columna">');
            for (let n = 1; n <= config.cartas_por_categoria; n++) {
                const clave = cat.id + '-' + n;
                const $carta = $('<button type="button" class="carta">')
                    .css('--color', cat.color)
                    .attr({ 'data-clave': clave, 'data-cat': cat.id, title: cat.nombre })
                    .append($('<span class="carta-num">').text(n));

                if (estado.cartas.includes(clave)) $carta.addClass('usada');
                $columna.append($carta);
            }
            $cuerpo.append($columna);
        });

        $tablero.append($cabecera, $cuerpo);
        actualizarProgreso();
    }

    function actualizarProgreso() {
        const total = categorias.length * (config ? config.cartas_por_categoria : 0);
        const usadas = $('.carta.usada').length;
        $('#progreso').text(total ? 'Tarjetas levantadas: ' + usadas + ' / ' + total : '');
    }

    // ---------- Levantar una tarjeta ----------
    $('#tablero').on('click', '.carta', function () {
        const $carta = $(this);
        if ($carta.hasClass('usada') || cargando) return;

        const cat = categorias.find(c => c.id === Number($carta.attr('data-cat')));
        const params = { categoria_id: cat.id };
        if (config.no_repetir && estado.usadas.length) params.excluir = estado.usadas.join(',');

        cargando = true;
        $carta.addClass('levantando');

        API.get('preguntas/aleatoria', params)
            .done(p => abrirModal(cat, p, $carta))
            .fail(function (xhr) {
                if (xhr.status === 404) {
                    abrirModal(cat, null, $carta, mensajeError(xhr));
                } else {
                    $carta.removeClass('levantando');
                    avisoError(xhr);
                }
            })
            .always(() => { cargando = false; });
    });

    function abrirModal(cat, pregunta, $carta, mensajeVacio) {
        preguntaActual = pregunta;
        $cartaActual = $carta;

        const $modal = $('#modal');
        const $cartaGrande = $modal.find('.carta-grande').removeClass('volteada').css('--color', cat.color);

        $modal.find('.frente-cat, .dorso-cat').text(cat.nombre);
        $modal.find('.pregunta-texto').text(pregunta ? pregunta.pregunta : mensajeVacio);
        $modal.find('.respuesta').addClass('oculto');
        $modal.find('.respuesta-texto').text(pregunta && pregunta.respuesta ? pregunta.respuesta : '');
        $('#btn-respuesta').toggle(!!(pregunta && config.mostrar_respuesta && pregunta.respuesta));
        $('#btn-cerrar').text(pregunta ? 'Listo ✓' : 'Cerrar');
        $modal.find('.temporizador').hide();

        $modal.removeClass('oculto');

        // Pequeña pausa para que se vea el color y luego se voltea mostrando la pregunta
        setTimeout(function () {
            $cartaGrande.addClass('volteada');
            if (pregunta) iniciarTemporizador();
        }, 650);
    }

    function cerrarModal() {
        detenerTemporizador();
        $('#modal').addClass('oculto');

        if ($cartaActual) {
            $cartaActual.removeClass('levantando');
            if (preguntaActual) {
                estado.usadas.push(preguntaActual.id);
                estado.cartas.push($cartaActual.attr('data-clave'));
                guardarEstado();
                $cartaActual.addClass('usada');
                actualizarProgreso();
            }
        }
        preguntaActual = null;
        $cartaActual = null;
    }

    function mostrarRespuesta() {
        if ($('#btn-respuesta').is(':visible')) {
            $('#modal .respuesta').removeClass('oculto');
            $('#btn-respuesta').hide();
            detenerTemporizador();
        }
    }

    // ---------- Temporizador ----------
    function iniciarTemporizador() {
        detenerTemporizador();
        const total = config.tiempo_segundos;
        const $t = $('#modal .temporizador').removeClass('alerta fin');
        if (!total) return;

        let restante = total;
        const pintar = function () {
            $t.find('.temporizador-num').text(restante + ' s');
            $t.find('.temporizador-barra').css('width', (restante / total * 100) + '%');
            $t.toggleClass('alerta', restante <= 5);
        };
        $t.show();
        pintar();

        temporizador = setInterval(function () {
            restante--;
            pintar();
            if (restante <= 0) {
                detenerTemporizador();
                $t.addClass('fin').find('.temporizador-num').text('¡Tiempo!');
            }
        }, 1000);
    }

    function detenerTemporizador() {
        clearInterval(temporizador);
        temporizador = null;
    }

    // ---------- Eventos ----------
    $('#btn-cerrar').on('click', cerrarModal);
    $('#btn-respuesta').on('click', mostrarRespuesta);

    $(document).on('keydown', function (e) {
        if ($('#modal').hasClass('oculto')) return;
        if (e.key === 'Escape') cerrarModal();
        if (e.key === ' ') { e.preventDefault(); mostrarRespuesta(); }
    });

    $('#btn-reiniciar').on('click', function () {
        if (!confirm('¿Reiniciar la partida? Todas las tarjetas vuelven a estar disponibles.')) return;
        estado = { usadas: [], cartas: [] };
        guardarEstado();
        dibujarTablero();
    });
});
