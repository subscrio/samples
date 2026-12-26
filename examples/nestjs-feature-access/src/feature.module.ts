import "reflect-metadata";
import {
  CanActivate, Controller, DynamicModule, ExecutionContext, ForbiddenException,
  Get, Inject, Injectable, Post, Req, SetMetadata, UnauthorizedException, UseGuards
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import type { FeatureAccess } from "./access.js";

const ACCESS = Symbol("feature-access");
const AUTHENTICATE = Symbol("authenticate");
const FEATURE = "required-feature";
export const RequiresFeature = (key: string) => SetMetadata(FEATURE, key);
export type Authenticate = (authorization: string | undefined) => Promise<string | null>;
interface Request {
  headers: { authorization?: string };
  customerKey?: string;
}

@Injectable()
export class SessionGuard implements CanActivate {
  constructor(@Inject(AUTHENTICATE) private readonly authenticate: Authenticate) {}
  async canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest<Request>();
    const customer = await this.authenticate(request.headers.authorization);
    if (!customer) throw new UnauthorizedException();
    request.customerKey = customer;
    return true;
  }
}

@Injectable()
export class FeatureGuard implements CanActivate {
  constructor(
    @Inject(Reflector) private readonly reflector: Reflector,
    @Inject(ACCESS) private readonly access: FeatureAccess
  ) {}
  async canActivate(context: ExecutionContext) {
    const key = this.reflector.getAllAndOverride<string>(FEATURE, [
      context.getHandler(), context.getClass()
    ]);
    if (!key) return true;
    const customer = context.switchToHttp().getRequest<Request>().customerKey;
    if (!customer) throw new UnauthorizedException();
    if (!(await this.access.enabled(customer, key))) {
      throw new ForbiddenException({ code: "feature_not_included", feature: key });
    }
    return true;
  }
}

@Injectable()
class ReportStore {
  private readonly reports = new Map<string, number>();
  count(customer: string) { return this.reports.get(customer) ?? 0; }
  add(customer: string) { this.reports.set(customer, this.count(customer) + 1); }
}

@Controller("reports")
@UseGuards(SessionGuard, FeatureGuard)
export class ReportsController {
  constructor(
    @Inject(ACCESS) private readonly access: FeatureAccess,
    @Inject(ReportStore) private readonly reports: ReportStore
  ) {}

  @Get("export")
  @RequiresFeature("report-export")
  export(@Req() request: Request) {
    return { customer: request.customerKey, format: "csv" };
  }

  @Post()
  async save(@Req() request: Request) {
    const customer = request.customerKey!;
    const limit = await this.access.limit(customer, "saved-report-limit");
    const used = this.reports.count(customer);
    if (used >= limit) throw new ForbiddenException({ code: "report_limit_reached", limit, used });
    this.reports.add(customer);
    return { limit, used: used + 1 };
  }
}

export class FeatureModule {
  static register(access: FeatureAccess, authenticate: Authenticate): DynamicModule {
    return {
      module: FeatureModule,
      controllers: [ReportsController],
      providers: [
        { provide: ACCESS, useValue: access },
        { provide: AUTHENTICATE, useValue: authenticate },
        SessionGuard, FeatureGuard, ReportStore
      ]
    };
  }
}

