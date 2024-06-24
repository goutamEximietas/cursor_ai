import { getSupportEmailTemplate } from "../utils/mailTemplates";
import { envConfiguration } from "../configs/env.config";
import { ISupportAttributes } from "../database/models/support";
import SupportRepository from "../database/repositories/Support.repository";
import { sendEmail, sendEmailWithAttachments } from "../utils/sendMail.utils";

class SupportService {
    private repository: SupportRepository = new SupportRepository();

    public async create(entity:ISupportAttributes,email:string){
        const dataToAdd = {...entity,createdBy:email,updatedBy:email};
        const response = await this.repository.create(dataToAdd);

        const supportEmail = envConfiguration.SUPPORT_EMAIL??"";
        if(response){
            const data=response?.supportFileKey??[];
            const emailSubject=`XceedHire-Support Ticket-#${response?.supportID??""}`;
            const emailBody = getSupportEmailTemplate(response);
            sendEmailWithAttachments(supportEmail,emailSubject,emailBody,data as any[])
        }

        return response;
    }

}

export default SupportService;