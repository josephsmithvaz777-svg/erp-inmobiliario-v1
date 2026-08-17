<?php

namespace App\Enums;

enum ActivityType: string
{
    case Note = 'note';
    case Call = 'call';
    case Visit = 'visit';
    case Email = 'email';

    public function label(): string
    {
        return match ($this) {
            self::Note => 'Nota',
            self::Call => 'Llamada',
            self::Visit => 'Visita',
            self::Email => 'Correo',
        };
    }
}
