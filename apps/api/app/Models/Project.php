<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Project extends Model
{
    protected $fillable = ['name', 'code', 'city', 'description', 'status', 'plan_path'];

    protected $hidden = ['plan_path'];

    protected $appends = ['plan_url'];

    public function urbanizations(): HasMany
    {
        return $this->hasMany(Urbanization::class);
    }

    public function getPlanUrlAttribute(): ?string
    {
        return $this->plan_path ? '/storage/'.$this->plan_path : null;
    }
}
