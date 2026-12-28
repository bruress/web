<?php
declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

final class User extends Model
{
    protected $table = 'users';
    protected $fillable = ['name', 'email', 'password_hash'];
    protected $hidden = ['password_hash'];
}
