import { IsNotEmpty, IsOptional, IsString, ValidateIf } from 'class-validator';

export class CreateDepartmentDto {
  @IsString()
  @IsNotEmpty({ message: 'Department name is required' })
  name: string;

  @IsOptional()
  @ValidateIf((_obj, val) => val !== null)
  @IsString()
  iconUrl?: string | null;
}
