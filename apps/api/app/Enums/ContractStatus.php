<?php

namespace App\Enums;

enum ContractStatus: string
{
    case Draft = 'draft';
    case Generated = 'generated';
    case Signed = 'signed';
    case Cancelled = 'cancelled';

    public function label(): string
    {
        return match ($this) {
            self::Draft => 'Borrador',
            self::Generated => 'Generado',
            self::Signed => 'Firmado',
            self::Cancelled => 'Anulado',
        };
    }
}
