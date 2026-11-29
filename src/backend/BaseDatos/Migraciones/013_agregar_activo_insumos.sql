USE bd_restaurante;
GO

IF COL_LENGTH('dbo.insumos', 'activo') IS NULL
BEGIN
    ALTER TABLE dbo.insumos
    ADD activo BIT NOT NULL
        CONSTRAINT DF_insumos_activo DEFAULT (1);
END;