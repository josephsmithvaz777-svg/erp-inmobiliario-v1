<?php

namespace App\Enums;

enum LotStatus: string
{
    case Available = 'available';
    case Reserved = 'reserved';
    case Sold = 'sold';
    case InProcess = 'in_process';
    case Cancelled = 'cancelled';

    public function label(): string
    {
        return match ($this) {
            self::Available => 'Disponible',
            self::Reserved => 'Separado',
            self::Sold => 'Vendido',
            self::InProcess => 'En proceso',
            self::Cancelled => 'Anulado',
        };
    }
}
