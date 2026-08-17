<?php

namespace App\Models;

use App\Enums\ContractStatus;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Contract extends Model
{
    protected $fillable = [
        'client_id',
        'lot_id',
        'reservation_id',
        'payment_plan_id',
        'number',
        'status',
        'pdf_path',
        'generated_at',
        'signed_at',
    ];

    protected function casts(): array
    {
        return [
            'status' => ContractStatus::class,
            'generated_at' => 'datetime',
            'signed_at' => 'datetime',
        ];
    }

    public function client(): BelongsTo
    {
        return $this->belongsTo(Client::class);
    }

    public function lot(): BelongsTo
    {
        return $this->belongsTo(Lot::class);
    }

    public function reservation(): BelongsTo
    {
        return $this->belongsTo(Reservation::class);
    }

    public function paymentPlan(): BelongsTo
    {
        return $this->belongsTo(PaymentPlan::class);
    }

    public function pdfUrl(): ?string
    {
        return $this->pdf_path ? url('storage/'.$this->pdf_path) : null;
    }
}
