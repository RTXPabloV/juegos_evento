$(function () {
    const $form = $('#form-config');

    // ===================== AJUSTES =====================
    API.get('config').done(function (cfg) {
        $form.find('[name=titulo]').val(cfg.titulo);
        $form.find('[name=cartas_por_categoria]').val(cfg.cartas_por_categoria);
        $form.find('[name=tiempo_segundos]').val(cfg.tiempo_segundos);
        $form.find('[name=mostrar_respuesta]').prop('checked', cfg.mostrar_respuesta);
        $form.find('[name=no_repetir]').prop('checked', cfg.no_repetir);
    }).fail(avisoError);

    $form.on('submit', function (e) {
        e.preventDefault();
        API.put('config', {
            titulo: $form.find('[name=titulo]').val(),
            cartas_por_categoria: Number($form.find('[name=cartas_por_categoria]').val()),
            tiempo_segundos: Number($form.find('[name=tiempo_segundos]').val()),
            mostrar_respuesta: $form.find('[name=mostrar_respuesta]').is(':checked'),
            no_repetir: $form.find('[name=no_repetir]').is(':checked')
        }).done(() => aviso('Ajustes guardados.')).fail(avisoError);
    });

    // ===================== CATEGORÍAS =====================
    function cargarCategorias() {
        API.get('categorias').done(function (lista) {
            const $tbody = $('#lista-categorias').empty();
            if (!lista.length) {
                $tbody.html('<tr><td colspan="6" class="vacio">Aún no hay categorías.</td></tr>');
                return;
            }
            lista.forEach(function (c) {
                $tbody.append(
                    '<tr data-id="' + c.id + '">' +
                        '<td><input type="color" class="c-color" value="' + esc(c.color) + '"></td>' +
                        '<td><input type="text" class="c-nombre" maxlength="100" value="' + esc(c.nombre) + '"></td>' +
                        '<td><input type="number" class="c-orden" value="' + c.orden + '"></td>' +
                        '<td><input type="checkbox" class="c-activa"' + (c.activa ? ' checked' : '') + '></td>' +
                        '<td><a href="preguntas.html?categoria=' + c.id + '">' + c.total_preguntas + '</a></td>' +
                        '<td class="celda-acciones">' +
                            '<button class="btn btn-chico btn-guardar" title="Guardar">💾</button>' +
                            '<button class="btn btn-chico btn-peligro btn-eliminar" title="Eliminar">🗑</button>' +
                        '</td>' +
                    '</tr>'
                );
            });
        }).fail(avisoError);
    }

    $('#form-categoria').on('submit', function (e) {
        e.preventDefault();
        const $f = $(this);
        API.post('categorias', {
            nombre: $f.find('[name=nombre]').val(),
            color: $f.find('[name=color]').val()
        }).done(function (r) {
            aviso(r.mensaje);
            $f.find('[name=nombre]').val('');
            cargarCategorias();
        }).fail(avisoError);
    });

    $('#lista-categorias')
        .on('click', '.btn-guardar', function () {
            const $fila = $(this).closest('tr');
            API.put('categorias/' + $fila.data('id'), {
                nombre: $fila.find('.c-nombre').val(),
                color: $fila.find('.c-color').val(),
                orden: Number($fila.find('.c-orden').val()),
                activa: $fila.find('.c-activa').is(':checked')
            }).done(function (r) { aviso(r.mensaje); cargarCategorias(); }).fail(avisoError);
        })
        .on('click', '.btn-eliminar', function () {
            const $fila = $(this).closest('tr');
            const nombre = $fila.find('.c-nombre').val();
            if (!confirm('¿Eliminar la categoría "' + nombre + '"? También se borrarán TODAS sus preguntas.')) return;
            API.del('categorias/' + $fila.data('id'))
                .done(function (r) { aviso(r.mensaje); cargarCategorias(); })
                .fail(avisoError);
        });

    cargarCategorias();
});
