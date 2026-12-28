<?php
declare(strict_types=1);

namespace App\Http;

abstract class ActionRequest
{
    public function __construct(protected readonly Request $request)
    {
    }

    /** @return array<string, Validator> */
    abstract protected function rules(): array;

    /** @param array<string, mixed> $values */
    protected function validateLogic(array $values): void
    {
    }

    /** @param array<string, mixed> $values */
    abstract protected function perform(array $values): Response;

    final public function run(): Response
    {
        $values = [];
        $errors = [];
        foreach ($this->rules() as $field => $validator) {
            $value = $this->request->body[$field] ?? null;
            $error = $validator->error($value);
            if ($error !== null) {
                $errors[$field] = $error;
            } else {
                $values[$field] = $value;
            }
        }
        if ($errors !== []) {
            throw new HttpException(422, ['message' => 'Validation failed', 'errors' => $errors]);
        }
        $this->validateLogic($values);
        return $this->perform($values);
    }
}
