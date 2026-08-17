<?php

namespace App\Http\Controllers\Api;

use App\Enums\LotStatus;
use App\Http\Controllers\Controller;
use App\Models\Installment;
use App\Models\Lot;
use App\Models\Payment;
use App\Models\Reservation;
use Illuminate\Support\Carbon;

class DashboardController extends Controller
{
    public function show()
    {
        Installment::query()
            ->whereIn('status', ['pending', 'partial'])
            ->whereDate('due_date', '<', Carbon::today())
            ->update(['status' => 'overdue']);

        $monthStart = Carbon::now()->startOfMonth();

        $incomeMonth = (float) Payment::query()
            ->whereDate('paid_at', '>=', $monthStart)
            ->sum('amount');

        return response()->json([
            'lots' => [
                'available' => Lot::query()->where('status', LotStatus::Available)->count(),
                'reserved' => Lot::query()->where('status', LotStatus::Reserved)->count(),
                'sold' => Lot::query()->where('status', LotStatus::Sold)->count(),
                'in_process' => Lot::query()->where('status', LotStatus::InProcess)->count(),
                'total' => Lot::query()->count(),
            ],
            'reservations_active' => Reservation::query()->where('status', 'active')->count(),
            'income_month' => $incomeMonth,
            'collections_month' => $incomeMonth,
            'overdue_installments' => Installment::query()->where('status', 'overdue')->count(),
        ]);
    }
}
