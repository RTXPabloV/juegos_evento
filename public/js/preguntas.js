$(function () {
    const $form = $('#form-pregunta');
    const $filtro = $('#filtro-categoria');
    let preguntas = [];

    // Categoría preseleccionada desde la URL (?categoria=ID)
    const catUrl = new URLSearchParams(location.search).get('categoria') || '';

    // ---------- Categorías en los <select> ----------
    API.get('categorias').done(function (lista) {
        if (!lista.length) {
            $('#lista-preguntas').html('<tr><td colspan="4" class="vacio">Primero crea una categoría en ' +
                '<a href="configuracion.html">Configurar</a>.</td></tr>');
            return;
        }
        const opciones = lista.map(c =>
            '<option value="' + c.id + '">' + esc(c.nombre) + (c.activa ? '' : ' (inactiva)') + '</option>'
        ).join('');
        $('.select-categorias').html(opciones);
        $filtro.append(opciones);

        if (catUrl) {
            $filtro.val(catUrl);
            $('.select-categorias').val(catUrl);
        }
        cargarPreguntas();
    }).fail(avisoError);

    // ---------- Listado ----------
    function cargarPreguntas() {
        const catId = $filtro.val();
        API.get('preguntas', catId ? { categoria_id: catId } : {}).done(function (lista) {
            preguntas = lista;
            const $tbody = $('#lista-preguntas').empty();
            $('#contador').text(lista.length + (lista.length === 1 ? ' pregunta' : ' preguntas'));

            if (!lista.length) {
                $tbody.html('<tr><td colspan="4" class="vacio">No hay preguntas todavía.</td></tr>');
                return;
            }
            lista.forEach(function (p) {
                $tbody.append(
                    '<tr data-id="' + p.id + '">' +
                        '<td><span class="etiqueta-cat" style="--color:' + esc(p.color) + '">' + esc(p.categoria) + '</span></td>' +
                        '<td>' + esc(p.pregunta) + '</td>' +
                        '<td class="texto-suave">' + (p.respuesta ? esc(p.respuesta) : '—') + '</td>' +
                        '<td class="celda-acciones">' +
                            '<button class="btn btn-chico btn-editar" title="Editar">✏️</button>' +
                            '<button class="btn btn-chico btn-peligro btn-eliminar" title="Eliminar">🗑</button>' +
                        '</td>' +
                    '</tr>'
                );
            });
            marcarFilaEditando();
        }).fail(avisoError);
    }

    $filtro.on('change', function () {
        if ($filtro.val()) $('.select-categorias').val($filtro.val());
        cargarPreguntas();
    });

    // ---------- Alta / edición ----------
    function limpiarFormulario() {
        const cat = $form.find('[name=categoria_id]').val();
        $form[0].reset();
        $form.find('[name=id]').val('');
        $form.find('[name=categoria_id]').val(cat);
        $('#titulo-form').text('Nueva pregunta');
        $('#btn-guardar').text('Guardar');
        $('#btn-cancelar').addClass('oculto');
        marcarFilaEditando();
    }

    function marcarFilaEditando() {
        const id = $form.find('[name=id]').val();
        $('#lista-preguntas tr').removeClass('editando');
        if (id) $('#lista-preguntas tr[data-id="' + id + '"]').addClass('editando');
    }

    $form.on('submit', function (e) {
        e.preventDefault();
        const id = $form.find('[name=id]').val();
        const datos = {
            categoria_id: Number($form.find('[name=categoria_id]').val()),
            pregunta: $form.find('[name=pregunta]').val(),
            respuesta: $form.find('[name=respuesta]').val()
        };
        const peticion = id ? API.put('preguntas/' + id, datos) : API.post('preguntas', datos);

        peticion.done(function (r) {
            aviso(r.mensaje);
            limpiarFormulario();
            cargarPreguntas();
            $form.find('[name=pregunta]').trigger('focus');
        }).fail(avisoError);
    });

    $('#btn-cancelar').on('click', limpiarFormulario);

    $('#lista-preguntas')
        .on('click', '.btn-editar', function () {
            const id = Number($(this).closest('tr').data('id'));
            const p = preguntas.find(x => x.id === id);
            if (!p) return;
            $form.find('[name=id]').val(p.id);
            $form.find('[name=categoria_id]').val(p.categoria_id);
            $form.find('[name=pregunta]').val(p.pregunta);
            $form.find('[name=respuesta]').val(p.respuesta || '');
            $('#titulo-form').text('Editar pregunta');
            $('#btn-guardar').text('Actualizar');
            $('#btn-cancelar').removeClass('oculto');
            marcarFilaEditando();
            $('html, body').animate({ scrollTop: $form.offset().top - 20 }, 200);
        })
        .on('click', '.btn-eliminar', function () {
            const id = $(this).closest('tr').data('id');
            if (!confirm('¿Eliminar esta pregunta?')) return;
            API.del('preguntas/' + id).done(function (r) {
                aviso(r.mensaje);
                if (String($form.find('[name=id]').val()) === String(id)) limpiarFormulario();
                cargarPreguntas();
            }).fail(avisoError);
        });

    // ---------- Carga rápida ----------
    $('#form-importar').on('submit', function (e) {
        e.preventDefault();
        const $f = $(this);
        API.post('preguntas/importar', {
            categoria_id: Number($f.find('[name=categoria_id]').val()),
            texto: $f.find('[name=texto]').val()
        }).done(function (r) {
            aviso(r.mensaje);
            $f.find('[name=texto]').val('');
            cargarPreguntas();
        }).fail(avisoError);
    });
});
