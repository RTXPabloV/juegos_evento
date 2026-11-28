$(function () {
    $.when(API.get('config'), API.get('categorias'))
        .done(function (rConfig, rCategorias) {
            const config = rConfig[0];
            const categorias = rCategorias[0];
            const activas = categorias.filter(c => c.activa);
            const preguntas = activas.reduce((suma, c) => suma + c.total_preguntas, 0);

            $('#titulo').text(config.titulo);
            document.title = config.titulo;
            $('#estado').text(
                activas.length + ' categorías activas · ' + preguntas + ' preguntas · ' +
                config.cartas_por_categoria + ' cartas por categoría · ' +
                (config.tiempo_segundos ? config.tiempo_segundos + ' s por pregunta' : 'sin límite de tiempo')
            );
        })
        .fail(function (xhr) {
            $('#estado').addClass('error').text('⚠ ' + mensajeError(xhr) + ' — revisa la conexión a MySQL en src/config.php');
        });
});
