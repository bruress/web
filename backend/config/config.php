<?php
declare(strict_types=1);

// The encrypted development example is overridden by config/local.php after make config-init.
// APP_KEY is supplied outside Git; test and production must be configured separately.
return [
    'dev' => [
        'db' => [
            'host' => 'postgres',
            'port' => '5432',
            'database' => 'app',
            'username' => 'app',
            'password' => 'enc:UlH6EGLQV3CtqdrVGSCPF5zZBDDrfh9RyTSbbV1itA5swYpJ+TmS5g3f6x/FdZLDFMnjyBaZzrv1Efxa/FPWJgpRsCmmzeDhb39tHA==',
        ],
    ],
    'test' => ['db' => []],
    'prod' => ['db' => []],
];
