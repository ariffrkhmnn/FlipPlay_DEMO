<?php

namespace App\Models;

// use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use PHPOpenSourceSaver\JWTAuth\Contracts\JWTSubject;

class User extends Authenticatable implements JWTSubject
{
    /** @use HasFactory<\Database\Factories\UserFactory> */
    use HasFactory, Notifiable;

    public const ROLES = ['user', 'creator'];

    /**
     * SENGAJA 'role' tidak ada di $fillable: kalau ada, siapa pun bisa
     * mendaftar dengan "role": "creator". Role hanya diisi lewat seeder.
     *
     * @var list<string>
     */
    protected $fillable = [
        'name',
        'email',
        'password',
    ];

    /**
     * @var list<string>
     */
    protected $hidden = [
        'password',
        'remember_token',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
        ];
    }

    public function isCreator(): bool
    {
        return $this->role === 'creator';
    }

    /**
     * Relasi many-to-many: koleksi media milik pengguna (lewat pivot media_user).
     */
    public function media(): BelongsToMany
    {
        return $this->belongsToMany(Media::class)->withTimestamps();
    }

    // ---------------- JWTSubject ----------------

    /** Nilai yang disimpan di klaim "sub" pada payload token. */
    public function getJWTIdentifier()
    {
        return $this->getKey();
    }

    /** Klaim tambahan di payload (kosong; role dibaca dari database oleh middleware). */
    public function getJWTCustomClaims(): array
    {
        return [];
    }
}
