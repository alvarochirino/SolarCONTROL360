-- Vistas para reportes y para conectar Excel, Power BI o Metabase.

CREATE VIEW obra.v_existencias AS
SELECT material, coalesce(destino, 'ALMACEN') AS lugar, round(sum((datos ->> 'cant')::numeric), 2) AS cantidad
FROM obra.movimientos GROUP BY 1, 2;

CREATE VIEW obra.v_hitos_por_proyecto AS
SELECT p.id, p.codigo, p.cliente,
       count(*) FILTER (WHERE h.estado = 'VALIDADO')  AS validados,
       count(*) FILTER (WHERE h.estado = 'CONCLUIDO') AS por_validar,
       count(*) FILTER (WHERE h.estado = 'INICIADO')  AS en_curso
FROM obra.proyectos p LEFT JOIN obra.hitos h ON h.proyecto_id = p.id
GROUP BY p.id, p.codigo, p.cliente;

CREATE VIEW obra.v_gastos AS
SELECT g.id, p.codigo AS proyecto, g.codigo, g.tipo, g.estado, g.fecha::date AS fecha,
       g.datos ->> 'proveedor' AS proveedor, (g.datos ->> 'total')::numeric AS total,
       (g.datos #>> '{pago,fecha}')::date AS fecha_pago, g.datos #>> '{pago,trans}' AS comprobante
FROM obra.gastos g JOIN obra.proyectos p ON p.id = g.proyecto_id;
