<?php

namespace App\Models;

use App\Enums\LotStatus;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Lot extends Model
{
    protected $fillable = [
        'block_id',
        'code',
        'area_m2',
        'front_m',
        'depth_m',
        'price',
        'status',
        'notes',
        'polygon',
    ];

    protected function casts(): array
    {
        return [
            'status' => LotStatus::class,
            'area_m2' => 'decimal:2',
            'front_m' => 'decimal:2',
            'depth_m' => 'decimal:2',
            'price' => 'decimal:2',
            'polygon' => 'array',
        ];
    }

    public function block(): BelongsTo
    {
        return $this->belongsTo(Block::class);
    }

    public function reservations(): HasMany
    {
        return $this->hasMany(Reservation::class);
    }

    public function label(): string
    {
        $block = $this->block;

        return trim(($block?->name ? $block->name.' ' : '').$this->code);
    }
}
