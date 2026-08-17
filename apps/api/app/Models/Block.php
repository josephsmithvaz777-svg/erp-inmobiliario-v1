<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Block extends Model
{
    protected $fillable = ['stage_id', 'name', 'code'];

    public function stage(): BelongsTo
    {
        return $this->belongsTo(Stage::class);
    }

    public function lots(): HasMany
    {
        return $this->hasMany(Lot::class);
    }
}
