//functions
import { User } from '../database/models/User.models';
export let panelistEmails:any;
export async function fetchPanelistEmails() {
    try {
        const panelists = await User.findAll({
            where: {
                role: 'PANELIST'
            },
            attributes: ['email'] 
        });
        panelistEmails = panelists.map(user => user.getDataValue('email'));
    } catch (error) {
        panelistEmails = []; 
    }
}


