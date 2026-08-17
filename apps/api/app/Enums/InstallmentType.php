<?php

namespace App\Enums;

enum InstallmentType: string
{
    case DownPayment = 'down_payment';
    case Installment = 'installment';
    case Penalty = 'penalty';

    public function label(): string
    {
        return match ($this) {
            self::DownPayment => 'Inicial',
            self::Installment => 'Cuota',
            self::Penalty => 'Mora / penalidad',
        };
    }
}
