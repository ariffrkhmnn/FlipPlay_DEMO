<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;

class CreatorSeeder extends Seeder
{
    /**
     * Satu-satunya cara membuat akun creator. 'role' tidak ada di $fillable,
     * jadi diisi lewat forceFill() dari seeder ini saja (bukan dari request).
     */
    public function run(): void
    {
        User::firstOrNew(['email' => 'creator@example.com'])
            ->forceFill([
                'name' => 'FlipPlay Creator',
                'password' => 'creator123',
                'role' => 'creator',
            ])
            ->save();
    }
}
