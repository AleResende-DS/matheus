import { Controller, Get, Post, Patch, Delete, Query, Param, Body, UseGuards, } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { AdminService } from './admin.service';
import { AdminGuard } from './admin.guard';
import { AdminOverviewQueryDto } from './dto/admin-overview.dto';
import { AdminLeadsQueryDto } from './dto/admin-leads.dto';
import { SkipSubscriptionCheck } from '../billing/guards/subscription.guard';
@ApiTags('admin')
@ApiBearerAuth()
@Controller('admin')
@UseGuards(AdminGuard)
@SkipSubscriptionCheck()
export class AdminController {
    constructor(private readonly adminService: AdminService) { }
    @Get('overview')
    @ApiOperation({ summary: 'Admin overview analytics' })
    getOverview(
    @Query()
    query: AdminOverviewQueryDto) {
        return this.adminService.getOverview(query.startDate, query.endDate);
    }
    @Get('ai-usage')
    @ApiOperation({ summary: 'Admin AI usage analytics' })
    getAiUsage(
    @Query()
    query: AdminOverviewQueryDto) {
        return this.adminService.getAiUsage(query.startDate, query.endDate);
    }
    @Get('leads')
    @ApiOperation({ summary: 'Admin leads list' })
    getLeads(
    @Query()
    query: AdminLeadsQueryDto) {
        return this.adminService.getLeads(query);
    }
    @Get('leads/specialties')
    @ApiOperation({ summary: 'Get distinct specialties' })
    getSpecialties() {
        return this.adminService.getSpecialties();
    }
    @Get('pricing')
    @ApiOperation({ summary: 'Get AI model pricing' })
    getPricing() {
        return this.adminService.getPricing();
    }
    @Post('pricing')
    @ApiOperation({ summary: 'Create AI model pricing' })
    createPricing(
    @Body()
    body: {
        provider: string;
        model: string;
        inputPricePer1MTokens: number;
        outputPricePer1MTokens: number;
        audioInputPricePer1MTokens?: number;
        supportsAudio?: boolean;
        isDefault?: boolean;
    }) {
        return this.adminService.createPricing(body);
    }
    @Get('pricing/unknown-models')
    @ApiOperation({ summary: 'Get AI runs with unknown pricing' })
    getUnknownModels() {
        return this.adminService.getUnknownModels();
    }
    @Post('pricing/backfill')
    @ApiOperation({ summary: 'Backfill costs for runs with null costUsd' })
    backfillCosts() {
        return this.adminService.backfillCosts();
    }
    @Patch('pricing/:id')
    @ApiOperation({ summary: 'Update AI model pricing' })
    updatePricing(
    @Param('id')
    id: string, 
    @Body()
    body: {
        inputPricePer1MTokens?: number;
        outputPricePer1MTokens?: number;
        audioInputPricePer1MTokens?: number;
        supportsAudio?: boolean;
        isActive?: boolean;
    }) {
        return this.adminService.updatePricing(id, body);
    }
    @Delete('pricing/:id')
    @ApiOperation({ summary: 'Delete AI model pricing' })
    deletePricing(
    @Param('id')
    id: string) {
        return this.adminService.deletePricing(id);
    }
    @Post('users/:userId/complimentary')
    @ApiOperation({ summary: 'Grant complimentary access to a user' })
    grantComplimentary(
    @Param('userId')
    userId: string, 
    @Body()
    body: {
        expiresAt?: string;
        reason?: string;
    }) {
        return this.adminService.grantComplimentary(userId, body.expiresAt, body.reason);
    }
    @Delete('users/:userId/complimentary')
    @ApiOperation({ summary: 'Revoke complimentary access from a user' })
    revokeComplimentary(
    @Param('userId')
    userId: string) {
        return this.adminService.revokeComplimentary(userId);
    }
}
