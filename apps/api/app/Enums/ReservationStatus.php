<?php

namespace App\Enums;

enum ReservationStatus: string
{
    case Active = 'active';
    case Converted = 'converted';
    case Expired = 'expired';
    case Cancelled = 'cancelled';

    public function label(): string
    {
        return match ($this) {
            self::Active => 'Activa',
            self::Converted => 'Convertida',
            self::Expired => 'Vencida',
            self::Cancelled => 'Anulada',
        };
    }
}
