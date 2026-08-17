<?php

namespace App\Enums;

enum UserRole: string
{
    case Admin = 'admin';
    case Sales = 'sales';
    case Collections = 'collections';
    case Viewer = 'viewer';

    public function label(): string
    {
        return match ($this) {
            self::Admin => 'Administrador',
            self::Sales => 'Ventas',
            self::Collections => 'Cobranza',
            self::Viewer => 'Consulta',
        };
    }
}
