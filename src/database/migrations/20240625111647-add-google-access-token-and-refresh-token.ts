'use strict';

module.exports = {
    up: async (queryInterface: any, Sequelize: any) => {
        // Add designation column
        await queryInterface.addColumn('Users', 'googleAccessToken', {
            type: Sequelize.STRING,
            allowNull: true,
            defaultValue: '',
        });
        await queryInterface.addColumn('Users', 'googleRefreshToken', {
            type: Sequelize.STRING,
            allowNull: true,
            defaultValue: '',
        });
    },

    down: async (queryInterface: any, Sequelize: any) => {
        // Remove designation column
        await queryInterface.removeColumn('Requisitions', 'googleAccessToken');
        await queryInterface.removeColumn('Requisitions', 'googleRefreshToken');
    },
};
