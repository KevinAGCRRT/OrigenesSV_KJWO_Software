/*
    014 - catalogo de cargos (tipo de empleado)
    Restaurante Origenes SV
*/
USE bd_restaurante;
GO

SET XACT_ABORT ON;

BEGIN TRY
    BEGIN TRANSACTION;

    -- 1. Catalogo de cargos.
    IF OBJECT_ID('dbo.cargos', 'U') IS NULL
    BEGIN
        CREATE TABLE dbo.cargos (
            id_cargo INT IDENTITY(1,1) PRIMARY KEY,
            nombre VARCHAR(40) NOT NULL UNIQUE,
            activo BIT NOT NULL DEFAULT 1
        );
    END;

    -- 2. Cargos iniciales (solo los que no existan).
    INSERT INTO dbo.cargos (nombre)
    SELECT v.nombre
    FROM (VALUES
        ('Gerente'),
        ('Coordinador'),
        ('Cajero'),
        ('Cocinero'),
        ('Ayudante de cocina'),
        ('Barista'),
        ('Mesero'),
        ('Limpieza')
    ) AS v(nombre)
    WHERE NOT EXISTS (SELECT 1 FROM dbo.cargos c WHERE c.nombre = v.nombre);

    -- 3. Columna id_cargo en empleados.
    --    Queda NULL para los empleados que ya existian; el backend la exige
    --    al crear o editar.
    IF COL_LENGTH('dbo.empleados', 'id_cargo') IS NULL
    BEGIN
        ALTER TABLE dbo.empleados
        ADD id_cargo INT NULL;
    END;

    COMMIT TRANSACTION;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT > 0
        ROLLBACK TRANSACTION;
    THROW;
END CATCH;
GO

-- 4. Llave foranea (en otro lote porque la columna se acaba de crear).
IF NOT EXISTS (
    SELECT 1 FROM sys.foreign_keys
    WHERE name = 'FK_empleados_cargos'
      AND parent_object_id = OBJECT_ID('dbo.empleados')
)
BEGIN
    ALTER TABLE dbo.empleados
    ADD CONSTRAINT FK_empleados_cargos
        FOREIGN KEY (id_cargo) REFERENCES dbo.cargos(id_cargo);
END;
GO

PRINT 'Migracion 014 ejecutada correctamente.';
GO
