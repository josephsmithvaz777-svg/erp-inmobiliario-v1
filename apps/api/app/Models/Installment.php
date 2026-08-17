<?php

namespace App\Models;

use App\Enums\InstallmentStatus;
use App\Enums\InstallmentType;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

class Installment extends Model
{
    protected $fillable = [
        'payment_plan_id',
        'type',
        'number',
        'due_date',
        'amount',
        'paid_amount',
        'status',
    ];

    protected function casts(): array
    {
        return [
            'type' => InstallmentType::class,
            'status' => InstallmentStatus::class,
            'due_date' => 'date',
            'amount' => 'decimal:2',
            'paid_amount' => 'decimal:2',
        ];
    }

    public function paymentPlan(): BelongsTo
    {
        return $this->belongsTo(PaymentPlan::class);
    }

    public function payments(): HasMany
    {
        return $this->hasMany(Payment::class);
    }

    public function remaining(): float
    {
        return max(0, (float) $this->amount - (float) $this->paid_amount);
    }

    public function refreshStatus(): void
    {
        if ((float) $this->paid_amount >= (float) $this->amount) {
            $this->status = InstallmentStatus::Paid;
        } elseif ((float) $this->paid_amount > 0) {
            $this->status = $this->due_date->lt(Carbon::today())
                ? InstallmentStatus::Overdue
                : InstallmentStatus::Partial;
        } elseif ($this->due_date->lt(Carbon::today())) {
            $this->status = InstallmentStatus::Overdue;
        } else {
            $this->status = InstallmentStatus::Pending;
        }

        $this->save();
    }

    public function scopeOverdue(Builder $query): Builder
    {
        return $query->where('status', InstallmentStatus::Overdue);
    }
}
