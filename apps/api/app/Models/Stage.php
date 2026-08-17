<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Stage extends Model
{
    protected $fillable = ['urbanization_id', 'name', 'code'];

    public function urbanization(): BelongsTo
    {
        return $this->belongsTo(Urbanization::class);
    }

    public function blocks(): HasMany
    {
        return $this->hasMany(Block::class);
    }
}
