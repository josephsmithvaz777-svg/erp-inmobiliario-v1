<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CompanySettingController;
use App\Http\Controllers\Api\ContractController;
use App\Http\Controllers\Api\CrmController;
use App\Http\Controllers\Api\DashboardController;
use App\Http\Controllers\Api\InventoryController;
use App\Http\Controllers\Api\SalesController;
use Illuminate\Support\Facades\Route;

Route::post('/login', [AuthController::class, 'login']);

Route::middleware('auth:sanctum')->group(function () {
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/me', [AuthController::class, 'me']);
    Route::get('/dashboard', [DashboardController::class, 'show']);

    Route::get('/company', [CompanySettingController::class, 'show']);
    Route::put('/company', [CompanySettingController::class, 'update'])->middleware('role:admin');
    Route::post('/company/logo', [CompanySettingController::class, 'uploadLogo'])->middleware('role:admin');

    Route::get('/inventory', [InventoryController::class, 'tree']);
    Route::get('/projects/{project}', [InventoryController::class, 'show']);
    Route::post('/projects', [InventoryController::class, 'storeProject'])->middleware('role:admin,sales');
    Route::put('/projects/{project}', [InventoryController::class, 'updateProject'])->middleware('role:admin,sales');
    Route::delete('/projects/{project}', [InventoryController::class, 'destroyProject'])->middleware('role:admin');
    Route::post('/projects/{project}/plan', [InventoryController::class, 'uploadPlan'])->middleware('role:admin,sales');
    Route::delete('/projects/{project}/plan', [InventoryController::class, 'deletePlan'])->middleware('role:admin,sales');
    Route::post('/projects/{project}/urbanizations', [InventoryController::class, 'storeUrbanization'])->middleware('role:admin,sales');
    Route::put('/urbanizations/{urbanization}', [InventoryController::class, 'updateUrbanization'])->middleware('role:admin,sales');
    Route::delete('/urbanizations/{urbanization}', [InventoryController::class, 'destroyUrbanization'])->middleware('role:admin,sales');
    Route::post('/urbanizations/{urbanization}/stages', [InventoryController::class, 'storeStage'])->middleware('role:admin,sales');
    Route::put('/stages/{stage}', [InventoryController::class, 'updateStage'])->middleware('role:admin,sales');
    Route::delete('/stages/{stage}', [InventoryController::class, 'destroyStage'])->middleware('role:admin,sales');
    Route::post('/stages/{stage}/blocks', [InventoryController::class, 'storeBlock'])->middleware('role:admin,sales');
    Route::put('/blocks/{block}', [InventoryController::class, 'updateBlock'])->middleware('role:admin,sales');
    Route::delete('/blocks/{block}', [InventoryController::class, 'destroyBlock'])->middleware('role:admin,sales');
    Route::post('/blocks/{block}/lots', [InventoryController::class, 'storeLot'])->middleware('role:admin,sales');
    Route::put('/lots/{lot}', [InventoryController::class, 'updateLot'])->middleware('role:admin,sales');
    Route::delete('/lots/{lot}', [InventoryController::class, 'destroyLot'])->middleware('role:admin,sales');

    Route::get('/clients', [CrmController::class, 'clients']);
    Route::post('/clients', [CrmController::class, 'storeClient'])->middleware('role:admin,sales');
    Route::get('/leads', [CrmController::class, 'leads']);
    Route::post('/leads', [CrmController::class, 'storeLead'])->middleware('role:admin,sales');
    Route::post('/leads/{lead}/convert', [CrmController::class, 'convertLead'])->middleware('role:admin,sales');
    Route::get('/pipeline', [CrmController::class, 'pipeline']);
    Route::post('/deals', [CrmController::class, 'storeDeal'])->middleware('role:admin,sales');
    Route::put('/deals/{deal}/move', [CrmController::class, 'moveDeal'])->middleware('role:admin,sales');
    Route::get('/activities', [CrmController::class, 'activities']);
    Route::post('/activities', [CrmController::class, 'storeActivity'])->middleware('role:admin,sales');

    Route::get('/reservations', [SalesController::class, 'reservations']);
    Route::post('/reservations', [SalesController::class, 'storeReservation'])->middleware('role:admin,sales');
    Route::delete('/reservations/{reservation}', [SalesController::class, 'destroyReservation'])->middleware('role:admin,sales,collections');
    Route::get('/payment-plans', [SalesController::class, 'paymentPlans']);
    Route::post('/payment-plans', [SalesController::class, 'storePaymentPlan'])->middleware('role:admin,sales,collections');
    Route::delete('/payment-plans/{paymentPlan}', [SalesController::class, 'destroyPaymentPlan'])->middleware('role:admin,sales,collections');
    Route::get('/payments', [SalesController::class, 'payments']);
    Route::post('/payments', [SalesController::class, 'storePayment'])->middleware('role:admin,sales,collections');

    Route::get('/contracts', [ContractController::class, 'index']);
    Route::post('/contracts', [ContractController::class, 'store'])->middleware('role:admin,sales');
    Route::post('/contracts/{contract}/generate', [ContractController::class, 'generate'])->middleware('role:admin,sales');
    Route::get('/contracts/{contract}/pdf', [ContractController::class, 'download']);
});
