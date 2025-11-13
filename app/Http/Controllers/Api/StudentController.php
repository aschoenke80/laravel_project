<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Student;
use Illuminate\Http\Request;

class StudentController extends Controller
{
    public function index()
    {
        return response()->json(Student::all());
    }

    public function show(Student $student)
    {
        return response()->json($student);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'id_number' => 'nullable|string',
            'name' => 'required|string|max:255',
            'major' => 'nullable|string',
            'email' => 'nullable|email',
            'phone' => 'nullable|string',
            'photo' => 'nullable|string',
        ]);
        $student = Student::create($data);
        return response()->json($student, 201);
    }

    public function update(Request $request, Student $student)
    {
        $data = $request->validate([
            'id_number' => 'nullable|string',
            'name' => 'required|string|max:255',
            'major' => 'nullable|string',
            'email' => 'nullable|email',
            'phone' => 'nullable|string',
            'photo' => 'nullable|string',
        ]);
        $student->update($data);
        return response()->json($student);
    }

    public function destroy(Student $student)
    {
        $student->delete();
        return response()->json(['deleted' => true]);
    }
}
