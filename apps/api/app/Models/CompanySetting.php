<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class CompanySetting extends Model
{
    protected $fillable = [
        'name',
        'ruc',
        'address',
        'city',
        'phone',
        'email',
        'website',
        'logo_path',
    ];

    public static function current(): self
    {
        return static::query()->firstOrCreate([]);
    }

    public function logoUrl(): ?string
    {
        if (! $this->logo_path) {
            return null;
        }

        return url('storage/'.$this->logo_path);
    }
}
